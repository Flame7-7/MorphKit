import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfA4",
  category: "PDF",
  title: "Resize PDF to A4",
  description: "Place each page on an A4 sheet, centered with its aspect ratio.",
  aliases: ["Fit PDF pages to A4","Make an A4 PDF"],
  keywords: ["resize","pdf"],
  input: "pdfs",
  output: "pdfs",
  fields: {},
  examples: [{"prompt":"Resize PDF to A4"},{"prompt":"Fit PDF pages to A4"},{"prompt":"Make an A4 PDF"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
