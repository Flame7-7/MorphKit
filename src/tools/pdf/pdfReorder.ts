import { selectedPages } from "../shared/catalog-options";
import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfReorder",
  category: "PDF",
  title: "Reorder PDF pages",
  description: "Select and order pages using a list of page numbers.",
  aliases: ["Arrange PDF pages","Set a PDF page sequence"],
  keywords: ["reorder","pdf","pages"],
  input: "pdfs",
  output: "pdfs",
  fields: {"pages":{"type":"text","label":"Page numbers or ranges","max":180,"default":"1"}},
  parseOptions: selectedPages,
  patterns: [/\b(?:reorder|arrange)\b.*\b(?:pdf )?pages?\b/i],
  examples: [{"prompt":"Reorder PDF pages"},{"prompt":"Arrange PDF pages"},{"prompt":"Set a PDF page sequence"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
