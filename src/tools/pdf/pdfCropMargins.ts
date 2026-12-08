import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfCropMargins",
  category: "PDF",
  title: "Crop PDF margins",
  description: "Inset the visible crop box without changing the underlying PDF content.",
  aliases: ["Trim PDF whitespace","Set an inset crop box"],
  keywords: ["crop","pdf","margins"],
  input: "pdfs",
  output: "pdfs",
  fields: {"inset":{"type":"number","label":"Inset (points)","min":1,"max":300,"default":20}},
  examples: [{"prompt":"Crop PDF margins"},{"prompt":"Trim PDF whitespace"},{"prompt":"Set an inset crop box"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
