import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfHeader",
  category: "PDF",
  title: "Add PDF header",
  description: "Draw header text at the top of each page.",
  aliases: ["Write text at top of PDF","Header text on PDF pages"],
  keywords: ["add","pdf","header"],
  input: "pdfs",
  output: "pdfs",
  fields: {"text":{"type":"text","label":"Text","max":160,"default":"Header"},"size":{"type":"number","label":"Font size","min":6,"max":92,"default":14}},
  examples: [{"prompt":"Add PDF header"},{"prompt":"Write text at top of PDF"},{"prompt":"Header text on PDF pages"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
