import { registry } from "../tools/registry.generated";
import type { Kind, ToolMetadata } from "../tools/types";

export { categories } from "../tools/types";
export type { Category, FileKind, Kind, OutputKind } from "../tools/types";

export type ToolId = keyof typeof registry;
export const toolIds = Object.keys(registry) as ToolId[];

export const kindLabels: Record<Kind, string> = {
  images: "images", pdfs: "PDFs", text: "text", files: "files", video: "video", audio: "audio",
  none: "no input", textPair: "two text inputs",
};

export const acceptsFiles: Partial<Record<Kind, string>> = {
  images: "image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp,.png,.jpg,.jpeg,.webp,.avif,.gif,.bmp",
  pdfs: "application/pdf,.pdf",
  video: "video/*,image/gif,.mp4,.webm,.mov,.m4v,.mkv,.avi,.gif",
  audio: "audio/*,.mp3,.wav,.ogg,.m4a,.opus,.flac",
};

export function toolDetails(id: ToolId): ToolMetadata {
  return registry[id].metadata;
}

export function accepts(input: Kind, output: Kind) {
  return input === output || input === "files" && output !== "none" && output !== "textPair";
}
