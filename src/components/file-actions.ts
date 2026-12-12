import type { FileKind, ToolId } from "@/lib/tools";
import { MAX_TEXT } from "@/lib/workflow";

export function fileActions(kind: FileKind, files: File[]): ToolId[] {
  const many = files.length > 1;
  switch (kind) {
    case "pdfs": return many ? ["pdfMerge", "pdfCompress", "pdfSplit", "pdfText", "zipFiles"]
      : ["pdfEdit", "pdfOrganize", "pdfCompress", "pdfSplit", "pdfText", "pdfRedactText", "pdfToImages", "pdfPageNumbers"];
    case "images": return ["imageResize", "imageConvert", "imageBackground", "imageEdit", "imageCompress", "imagesToPdf",
      many ? "imageCollage" : "imageCrop", "imageOcr", "imageStripMetadata", "colorImagePalette"];
    case "video": return [many ? "videoConcat" : "videoTrim", "videoCompress", "videoConvert", "videoAudio", "videoThumbnail"];
    case "audio": return [many ? "audioMerge" : "audioTrim", "audioConvert", "audioNormalize", "audioWaveform", "audioSpeed"];
    case "files": {
      const file = files[0];
      if (!many && /\.zip$/i.test(file.name)) return ["fileUnzip", "fileZipList", "hashFiles", "fileInfo"];
      const choices: ToolId[] = [];
      if (!many && file.size <= MAX_TEXT) {
        if (/\.json$/i.test(file.name)) choices.push("jsonFormat", "jsonValidate", "jsonToCsv", "jsonMinify");
        else if (/\.tsv$/i.test(file.name)) choices.push("tsvToCsv");
        else if (/\.csv$/i.test(file.name)) choices.push("csvToJson", "csvToMarkdown", "csvToTsv");
        else if (/\.(txt|log|md)$/i.test(file.name)) choices.push("textCount", "textUnique", "textSort", "textReplace");
      }
      return [...choices, "zipFiles", "fileInfo", "hashFiles", ...(many ? ["batchRename", "dedupeFiles"] as const : [])];
    }
  }
}

export function fileQuestion(kind: FileKind, files: File[]) {
  if (kind === "images") return "Resize, convert or remove background?";
  if (kind === "pdfs") return files.length > 1 ? "Merge, split or compress these PDFs?" : "Edit, organize or compress this PDF?";
  if (kind === "audio") return "What should I do with this audio?";
  if (kind === "video") return "Trim, compress or convert video?";
  return files.length > 1 ? "What should I do with these files?" : "What should I do with this file?";
}
