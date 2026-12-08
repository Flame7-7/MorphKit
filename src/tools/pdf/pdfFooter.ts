import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfFooter",
  category: "PDF",
  title: "Add PDF footer",
  description: "Draw footer text at the bottom of each page.",
  aliases: ["Write text at bottom of PDF","Footer text on PDF pages"],
  keywords: ["add","pdf","footer"],
  input: "pdfs",
  output: "pdfs",
  fields: {"text":{"type":"text","label":"Text","max":160,"default":"Footer"},"size":{"type":"number","label":"Font size","min":6,"max":92,"default":14}},
  examples: [{"prompt":"Add PDF footer"},{"prompt":"Write text at bottom of PDF"},{"prompt":"Footer text on PDF pages"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
