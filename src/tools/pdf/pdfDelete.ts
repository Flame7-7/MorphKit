import { selectedPages } from "../shared/catalog-options";
import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfDelete",
  category: "PDF",
  title: "Delete PDF pages",
  description: "Remove specified page numbers or ranges.",
  aliases: ["Remove pages from a PDF","Drop selected PDF pages"],
  keywords: ["delete","pdf","pages"],
  input: "pdfs",
  output: "pdfs",
  fields: {"pages":{"type":"text","label":"Page numbers or ranges","max":180,"default":"1"}},
  parseOptions: selectedPages,
  patterns: [/\b(?:delete|remove|drop)\b.*\b(?:pdf )?pages?\b/i],
  examples: [{"prompt":"Delete PDF pages"},{"prompt":"Remove pages from a PDF"},{"prompt":"Drop selected PDF pages"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
