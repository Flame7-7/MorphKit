import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textTruncate",
  category: "Text",
  title: "Truncate text",
  description: "Keep the first N characters.",
  aliases: ["Cut text to a character limit","Shorten to N characters"],
  keywords: ["truncate","text"],
  input: "text",
  output: "text",
  fields: {"length":{"type":"number","label":"Characters","min":1,"max":10000,"default":120}},
  examples: [{"prompt":"Truncate text","input":{"kind":"text","text":"hello"},"expect":"hello"},{"prompt":"Cut text to a character limit"},{"prompt":"Shorten to N characters"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
