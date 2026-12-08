import { numberStart } from "../shared/catalog-options";
import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfPageNumbers",
  category: "PDF",
  title: "Add PDF page numbers",
  description: "Print a running page number at the bottom of every page.",
  aliases: ["Add page numbers to PDF","Number PDF pages"],
  keywords: ["add","pdf","page","numbers"],
  input: "pdfs",
  output: "pdfs",
  fields: {"start":{"type":"number","label":"First page number","min":0,"max":9999,"default":1}},
  parseOptions: numberStart,
  examples: [{"prompt":"Add PDF page numbers"},{"prompt":"Add page numbers to PDF"},{"prompt":"Number PDF pages"}],
  patterns: [/\bpage\s+numbers?\b.*\bpdfs?\b|\bpdfs?\b.*\bpage\s+numbers?\b/i],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-extras")).pageNumbers(step, data);
