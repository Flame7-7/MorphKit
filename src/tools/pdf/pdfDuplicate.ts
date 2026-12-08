import { selectedPages } from "../shared/catalog-options";
import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfDuplicate",
  category: "PDF",
  title: "Duplicate PDF pages",
  description: "Insert a copy of each selected page immediately after it.",
  aliases: ["Copy pages inside PDF","Repeat selected PDF pages"],
  keywords: ["duplicate","pdf","pages"],
  input: "pdfs",
  output: "pdfs",
  fields: {"pages":{"type":"text","label":"Page numbers or ranges","max":180,"default":"1"}},
  parseOptions: selectedPages,
  patterns: [/\b(?:duplicate|repeat)\b.*\b(?:pdf )?pages?\b/i],
  examples: [{"prompt":"Duplicate PDF pages"},{"prompt":"Copy pages inside PDF"},{"prompt":"Repeat selected PDF pages"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
