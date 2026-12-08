import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfSetMetadata",
  category: "PDF",
  title: "Set PDF metadata",
  description: "Apply a title, author, and subject.",
  aliases: ["Edit PDF title and author","Update PDF document information"],
  keywords: ["set","pdf","metadata"],
  input: "pdfs",
  output: "pdfs",
  fields: {"title":{"type":"text","label":"Title","max":180,"default":"Document"},"author":{"type":"text","label":"Author","max":120,"default":"Author"},"subject":{"type":"text","label":"Subject","max":200,"default":"Subject"}},
  examples: [{"prompt":"Set PDF metadata"},{"prompt":"Edit PDF title and author"},{"prompt":"Update PDF document information"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
