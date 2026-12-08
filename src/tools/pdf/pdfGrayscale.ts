import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfGrayscale",
  category: "PDF",
  title: "Grayscale PDF",
  description: "Render pages in grayscale. Text selection, links, forms, and accessibility tags are lost.",
  aliases: ["Make PDF black and white","Convert PDF to grayscale"],
  keywords: ["grayscale","pdf"],
  input: "pdfs",
  output: "pdfs",
  fields: {"dpi":{"type":"number","label":"Resolution (DPI)","min":45,"max":160,"default":100},"quality":{"type":"number","label":"JPEG quality","min":25,"max":95,"default":75}},
  examples: [{"prompt":"Grayscale PDF"},{"prompt":"Make PDF black and white"},{"prompt":"Convert PDF to grayscale"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-extras")).rasterPdf(step, data);
