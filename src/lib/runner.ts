import { registry } from "../tools/registry.generated";
import type { RunContext, ToolData, ToolResult } from "../tools/types";
import { accepts, kindLabels, toolDetails } from "./tools";
import { MAX_BYTES, MAX_FILES, MAX_TEXT, parsePlan } from "./workflow";

export type { ToolData, ToolResult } from "../tools/types";

const mediaLimit = 48 * 1024 * 1024;
const videoExtension = /\.(mp4|webm|mov|m4v|mkv|avi|gif)$/i;
const audioExtension = /\.(mp3|wav|ogg|m4a|opus|flac)$/i;

function validateData(data: ToolData, allowEmptyText = false) {
  if (data.kind === "none") return;
  if (data.kind === "textPair") {
    if (data.first.length + data.second.length > MAX_TEXT) throw new Error("Both inputs together are limited to one million characters.");
    if (!allowEmptyText && !data.first.length && !data.second.length) throw new Error("Add text to at least one input.");
    return;
  }
  if (data.kind === "text") {
    if (data.text.length > MAX_TEXT) throw new Error("Text is limited to one million characters.");
    if (!allowEmptyText && !data.text.length) throw new Error("Add text before running the workflow.");
  } else {
    if (!data.files.length) throw new Error("Add at least one file before running the workflow.");
    if (data.files.length > MAX_FILES || data.files.reduce((sum, file) => sum + file.size, 0) > MAX_BYTES) {
      throw new Error("A workflow can process up to 24 files and 60 MiB at a time.");
    }
    if (data.kind === "images" && !data.files.every((file) => /^(?:image\/(?:png|jpeg|webp|avif|gif|bmp))$/.test(file.type) || /\.(?:png|jpe?g|webp|avif|gif|bmp)$/i.test(file.name))) throw new Error("Use PNG, JPEG or WebP image files.");
    if (data.kind === "pdfs" && !data.files.every((file) => file.type === "application/pdf" || !file.type && /\.pdf$/i.test(file.name))) throw new Error("Use PDF files for this workflow.");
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
  onArtifact?: (data: ToolResult) => void, context?: RunContext): Promise<ToolResult> {
  const { steps } = parsePlan(value);
  validateData(input);
  let data = input;
  let result: ToolResult | undefined;
  for (const [index, step] of steps.entries()) {
    context?.signal?.throwIfAborted();
    const tool = toolDetails(step.tool);
    if (!accepts(tool.input, data.kind)) throw new Error(tool.title + " needs " + kindLabels[tool.input] + ".");
    onStep?.(index);
    try {
      const run = await registry[step.tool].run();
      result = await run(step, data, context);
      if (result.kind !== tool.output) throw new Error("This tool returned an unexpected output type.");
      data = result;
      if (index < steps.length - 1) validateData(data, true);
      onArtifact?.(result);
    } catch (error) {
      throw new Error(tool.title + ": " + (error instanceof Error ? error.message : "Processing failed."), { cause: error });
    }
  }
  if (!result) throw new Error("Add a tool to the workflow.");
  return result;
}
