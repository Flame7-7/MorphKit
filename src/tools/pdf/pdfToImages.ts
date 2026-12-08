import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfToImages",
  category: "PDF",
  title: "Convert PDF to images",
  description: "Render each PDF page into a separately downloadable PNG.",
  aliases: ["Export PDF pages as PNG","Rasterize PDF pages to pictures"],
  keywords: ["convert","pdf","images"],
  input: "pdfs",
  output: "images",
  fields: {"dpi":{"type":"number","label":"Resolution (DPI)","min":45,"max":160,"default":110}},
  examples: [{"prompt":"Convert PDF to images"},{"prompt":"Export PDF pages as PNG"},{"prompt":"Rasterize PDF pages to pictures"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-extras")).rasterPdf(step, data);
