import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textPad",
  category: "Text",
  title: "Pad text",
  description: "Pad on the right with a chosen character.",
  aliases: ["Pad text to a fixed length","Add padding to text"],
  keywords: ["pad","text"],
  input: "text",
  output: "text",
  fields: {"length":{"type":"number","label":"Width","min":1,"max":1000,"default":20},"character":{"type":"text","label":"Pad with","max":10,"default":"_"}},
  examples: [{"prompt":"Pad text","input":{"kind":"text","text":"hello"},"expect":"hello_______________"},{"prompt":"Pad text to a fixed length"},{"prompt":"Add padding to text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
