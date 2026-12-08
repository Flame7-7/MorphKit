import { defineTool } from "../types";
export { pdf as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imagesToPdf","category":"PDF","title":"Images to PDF","description":"Make a PDF with one image per page.","icon":"FileImage",
  aliases: ["Convert PNG to PDF","Make a PDF from photos"], keywords: ["images"],
  input: "images", output: "pdfs", fields: {},
  patterns: [/\b(?:into|to)\s+(?:a\s+)?pdf\b|\bpdf\b.*\bfrom\b.*\b(?:images?|photos?|pngs?|jpe?gs?)\b/i],
  exclude: /\b(?:word|docx?|xlsx?|powerpoint|pptx?|html|text|csv|json|page numbers?)\b/i,
  examples: [{"prompt":"Images to PDF"},{"prompt":"Convert PNG to PDF"},{"prompt":"Make a PDF from photos"}],
});
