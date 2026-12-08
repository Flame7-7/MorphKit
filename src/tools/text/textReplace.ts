import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textReplace",
  category: "Text",
  title: "Find and replace text",
  description: "Replace every occurrence of literal text.",
  aliases: ["Replace literal text","Substitute a phrase"],
  keywords: ["find","and","replace","text"],
  input: "text",
  output: "text",
  fields: {"find":{"type":"text","label":"Find","max":200,"preserveWhitespace":true,"default":"cat"},"replacement":{"type":"text","label":"Replace with","allowEmpty":true,"max":500,"preserveWhitespace":true,"default":"dog"}},
  examples: [{"prompt":"Find and replace text","input":{"kind":"text","text":"cat cat"},"expect":"dog dog"},{"prompt":"Replace literal text"},{"prompt":"Substitute a phrase"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
