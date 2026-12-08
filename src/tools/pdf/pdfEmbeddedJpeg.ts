import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfEmbeddedJpeg",
  category: "PDF",
  title: "Extract embedded JPEGs from PDF",
  description: "Extract JPEG streams stored in a PDF as separate images.",
  aliases: ["Extract embedded PDF photos","Get stored JPEGs from PDF"],
  keywords: ["extract","embedded","jpegs","from","pdf"],
  input: "pdfs",
  output: "images",
  fields: {},
  examples: [{"prompt":"Extract embedded JPEGs from PDF"},{"prompt":"Extract embedded PDF photos"},{"prompt":"Get stored JPEGs from PDF"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
