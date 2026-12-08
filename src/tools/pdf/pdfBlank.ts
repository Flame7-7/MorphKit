import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfBlank",
  category: "PDF",
  title: "Insert blank PDF page",
  description: "Place a blank page after a specified page.",
  aliases: ["Add a blank page to PDF","Insert an empty page in PDF"],
  keywords: ["insert","blank","pdf","page"],
  input: "pdfs",
  output: "pdfs",
  fields: {"after":{"type":"number","label":"Insert after page","min":0,"max":2000,"default":1}},
  examples: [{"prompt":"Insert blank PDF page"},{"prompt":"Add a blank page to PDF"},{"prompt":"Insert an empty page in PDF"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
