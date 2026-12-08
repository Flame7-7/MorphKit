import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfCompress",
  category: "PDF",
  title: "Compress PDF",
  description: "Rasterize pages at a lower resolution. Text selection, links, forms, and accessibility tags are lost. Small PDFs may grow.",
  aliases: ["Make my PDF smaller","Reduce PDF file size"],
  keywords: ["compress","pdf"],
  input: "pdfs",
  output: "pdfs",
  fields: {"dpi":{"type":"number","label":"Resolution (DPI)","min":45,"max":160,"default":85},"quality":{"type":"number","label":"JPEG quality (%)","min":25,"max":90,"default":58}},
  examples: [{"prompt":"Compress PDF"},{"prompt":"Make my PDF smaller"},{"prompt":"Reduce PDF file size"}],
  execution: "page",
  patterns: [/\b(?:compress|shrink|smaller|reduce)\b.*\bpdfs?\b|\bpdfs?\b.*\b(?:compress|shrink|smaller|reduce)\b/i],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-extras")).rasterPdf(step, data);
