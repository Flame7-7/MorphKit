import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textWrap",
  category: "Text",
  title: "Wrap lines",
  description: "Wrap at word boundaries within a chosen column width.",
  aliases: ["Wrap text at a column width","Word wrap"],
  keywords: ["wrap","lines"],
  input: "text",
  output: "text",
  fields: {"width":{"type":"number","label":"Column width","min":8,"max":256,"default":72}},
  examples: [{"prompt":"Wrap lines","input":{"kind":"text","text":"one two three"},"expect":"one two three"},{"prompt":"Wrap text at a column width"},{"prompt":"Word wrap"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
