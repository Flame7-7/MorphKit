import type { ToolId } from "@/lib/tools";

export const recipes = [
  { title: "Instagram-ready photo", command: "Crop images to a square, then resize to 1080 px wide", tools: ["imageCrop", "imageResize"] },
  { title: "Shrink a PDF for email", command: "Compress PDF", tools: ["pdfCompress"] },
  { title: "Combine PDFs", command: "Merge PDFs", tools: ["pdfMerge"] },
  { title: "Make a sticker", command: "Remove the background, then crop to a square", tools: ["imageBackground", "imageCrop"] },
  { title: "Passport photo size", command: "Crop images to a square, then resize to 600 px wide", tools: ["imageCrop", "imageResize"] },
  { title: "Extract text from a screenshot", command: "Read text from images", tools: ["imageOcr"] },
] as const satisfies readonly { title: string; command: string; tools: readonly ToolId[] }[];
