import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfStripMetadata",
  category: "PDF",
  title: "Strip PDF metadata",
  description: "Copy pages into a new PDF without the original document-level metadata.",
  aliases: ["Remove document metadata from PDF","Clean PDF document information"],
  keywords: ["strip","pdf","metadata"],
  input: "pdfs",
  output: "pdfs",
  fields: {},
  examples: [{"prompt":"Strip PDF metadata"},{"prompt":"Remove document metadata from PDF"},{"prompt":"Clean PDF document information"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
