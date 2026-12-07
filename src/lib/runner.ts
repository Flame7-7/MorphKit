import { createZip, isPdf, runPdf } from "./file-tools";
import { generateQr, isImage, renderImage } from "./image-tools";
import { runText } from "./text-tools";
import { accepts, kindLabels, toolDetails, type Kind } from "./tools";
import { MAX_BYTES, MAX_FILES, MAX_TEXT, parsePlan } from "./workflow";

export type ToolData = { kind: "text"; text: string } | { kind: Exclude<Kind, "text">; files: File[] };

function validateData(data: ToolData, allowEmptyText = false) {
  if (data.kind === "text") {
    if (data.text.length > MAX_TEXT) throw new Error("Text is limited to one million characters.");
    if (!allowEmptyText && !data.text.length) throw new Error("Add text before running the workflow.");
  } else {
    if (!data.files.length) throw new Error("Add at least one file before running the workflow.");
    if (data.files.length > MAX_FILES || data.files.reduce((sum, file) => sum + file.size, 0) > MAX_BYTES) {
      throw new Error("A workflow can process up to 24 files and 60 MiB at a time.");
    }
    if (data.kind === "images" && !data.files.every(isImage)) throw new Error("Use PNG, JPEG or WebP image files.");
    if (data.kind === "pdfs" && !data.files.every(isPdf)) throw new Error("Use PDF files for this workflow.");
  }
}

export async function runWorkflow(value: unknown, input: ToolData, onStep?: (index: number) => void): Promise<ToolData> {
  const { steps } = parsePlan(value);
  validateData(input);
  let data = input;
  for (const [index, step] of steps.entries()) {
    const tool = toolDetails(step.tool);
    if (!accepts(tool.input, data.kind)) throw new Error(tool.title + " needs " + kindLabels[tool.input] + ".");
    onStep?.(index);
    try {
      if (step.tool === "zipFiles") {
        const files = data.kind === "text" ? [new File([data.text], "result.txt", { type: "text/plain" })] : data.files;
        data = { kind: "files", files: [await createZip(files)] };
      } else if (data.kind === "text") {
        data = step.tool === "qrCode" ?
          { kind: "images", files: [await generateQr(data.text)] } :
          { kind: "text", text: await runText(step, data.text) };
      } else if (tool.category === "PDF") {
        data = { kind: "pdfs", files: await runPdf(step, data.files) };
      } else {
        const result = [];
        for (const file of data.files) result.push(await renderImage(file, step));
        data = { kind: "images", files: result };
      }
      if (index < steps.length - 1) validateData(data, true);
    } catch (error) {
      throw new Error(tool.title + ": " + (error instanceof Error ? error.message : "Processing failed."), { cause: error });
    }
  }
  return data;
}
