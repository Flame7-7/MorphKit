import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfReverse",
  category: "PDF",
  title: "Reverse PDF pages",
  description: "Reverse the order of pages.",
  aliases: ["Flip PDF page order","Last PDF page first"],
  keywords: ["reverse","pdf","pages"],
  input: "pdfs",
  output: "pdfs",
  fields: {},
  examples: [{"prompt":"Reverse PDF pages"},{"prompt":"Flip PDF page order"},{"prompt":"Last PDF page first"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
