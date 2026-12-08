import { splitSize } from "../shared/catalog-options";
import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfSplit",
  category: "PDF",
  title: "Split PDF by page interval",
  description: "Save groups of pages as separate PDFs.",
  aliases: ["Split PDF every N pages","Cut a PDF into multiple documents"],
  keywords: ["split","pdf","page","interval"],
  input: "pdfs",
  output: "pdfs",
  fields: {"every":{"type":"number","label":"Pages per file","min":1,"max":500,"default":1}},
  parseOptions: splitSize,
  patterns: [/\bsplit\b.*\bpdf\b/i],
  examples: [{"prompt":"Split PDF by page interval"},{"prompt":"Split PDF every N pages"},{"prompt":"Cut a PDF into multiple documents"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
