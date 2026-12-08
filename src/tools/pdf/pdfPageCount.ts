import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfPageCount",
  category: "PDF",
  title: "Count PDF pages",
  description: "Count pages in each selected PDF.",
  aliases: ["PDF page count","How many pages in my PDF"],
  keywords: ["count","pdf","pages"],
  input: "pdfs",
  output: "text",
  fields: {},
  examples: [{"prompt":"Count PDF pages"},{"prompt":"PDF page count"},{"prompt":"How many pages in my PDF"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
