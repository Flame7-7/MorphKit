import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textRepeat",
  category: "Text",
  title: "Repeat text",
  description: "Repeat the input on separate lines.",
  aliases: ["Duplicate text several times","Print this line repeatedly"],
  keywords: ["repeat","text"],
  input: "text",
  output: "text",
  fields: {"times":{"type":"number","label":"Copies","min":2,"max":200,"default":2}},
  examples: [{"prompt":"Repeat text","input":{"kind":"text","text":"hello"},"expect":"hello\nhello"},{"prompt":"Duplicate text several times"},{"prompt":"Print this line repeatedly"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
