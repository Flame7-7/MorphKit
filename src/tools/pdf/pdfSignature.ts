import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfSignature",
  category: "PDF",
  title: "Draw signature on PDF",
  description: "Place a typed signature label on the last page. This does not digitally sign the file.",
  aliases: ["Add typed signature to PDF","Place a signature on the last page"],
  keywords: ["draw","signature","pdf"],
  input: "pdfs",
  output: "pdfs",
  fields: {"text":{"type":"text","label":"Text","max":160,"default":"Signed by Avery"},"size":{"type":"number","label":"Font size","min":6,"max":92,"default":14}},
  examples: [{"prompt":"Draw signature on PDF"},{"prompt":"Add typed signature to PDF"},{"prompt":"Place a signature on the last page"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
