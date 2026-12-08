import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfNup",
  category: "PDF",
  title: "N-up PDF",
  description: "Arrange PDF pages on a grid of A4 sheets.",
  aliases: ["Place multiple PDF pages on each sheet","PDF handout layout"],
  keywords: ["pdf"],
  input: "pdfs",
  output: "pdfs",
  fields: {"columns":{"type":"number","label":"Columns","min":1,"max":4,"default":2},"rows":{"type":"number","label":"Rows","min":1,"max":4,"default":2}},
  examples: [{"prompt":"N-up PDF"},{"prompt":"Place multiple PDF pages on each sheet"},{"prompt":"PDF handout layout"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
