import { createZip, isPdf, runPdf } from "./file-tools";
import { generateQr, isImage, renderImage } from "./image-tools";
import { runText } from "./text-tools";
import { accepts, kindLabels, toolDetails, type Kind } from "./tools";
import { MAX_BYTES, MAX_FILES, MAX_TEXT, parsePlan } from "./workflow";

export type ToolData = { kind: "text"; text: string } | { kind: Exclude<Kind, "text">; files: File[] };

const mediaLimit = 48 * 1024 * 1024;
const videoExtension = /\.(mp4|webm|mov|m4v|mkv|avi|gif)$/i;
const audioExtension = /\.(mp3|wav|ogg|m4a|opus|flac)$/i;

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
    if (data.kind === "video" || data.kind === "audio") {
      const pattern = data.kind === "video" ? videoExtension : audioExtension;
      if (!data.files.every((file) => file.type.startsWith(data.kind + "/") || pattern.test(file.name))) {
        throw new Error("Choose supported " + kindLabels[data.kind] + " files.");
      }
      if (data.files.length > 4 || data.files.reduce((bytes, file) => bytes + file.size, 0) > mediaLimit) {
        throw new Error("A media workflow supports up to four files and 48 MiB in total.");
      }
    }
  }
}

export async function runWorkflow(value: unknown, input: ToolData, onStep?: (index: number) => void,
  onArtifact?: (data: ToolData) => void): Promise<ToolData> {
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
      } else if (step.tool === "imageOcr" || step.tool === "pdfText") {
        const { readImages, readPdfs } = await import(/* webpackChunkName: "heavy-ocr-tools" */ "./ocr-tools");
        const text = step.tool === "pdfText" ? await readPdfs(data.files) : await readImages(data.files);
        data = { kind: "text", text };
      } else if (data.kind === "video") {
        const { processVideo } = await import(/* webpackChunkName: "heavy-media" */ "./media-tools");
        data = { kind: step.tool === "videoAudio" ? "audio" : "video", files: await processVideo(step, data.files) };
      } else if (step.tool === "imageBackground" || step.tool === "imageBlurFaces") {
        const { blurFaces, removeBackground } = await import(/* webpackChunkName: "heavy-vision" */ "./vision-tools");
        const files = [];
        for (const file of data.files) files.push(step.tool === "imageBackground" ?
          await removeBackground(file) : await blurFaces(file, Number(step.options.strength)));
        data = { kind: "images", files };
      } else if (tool.category === "PDF") {
        data = { kind: "pdfs", files: await runPdf(step, data.files) };
      } else if (data.kind === "images") {
        const result = [];
        for (const file of data.files) result.push(await renderImage(file, step));
        data = { kind: "images", files: result };
      } else {
        throw new Error("This operation is not available for " + kindLabels[data.kind] + ".");
      }
      if (index < steps.length - 1) validateData(data, true);
      onArtifact?.(data);
    } catch (error) {
      throw new Error(tool.title + ": " + (error instanceof Error ? error.message : "Processing failed."), { cause: error });
    }
  }
  return data;
}
