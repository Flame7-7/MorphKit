import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textRemovePunctuation",
  category: "Text",
  title: "Remove punctuation",
  description: "Remove Unicode punctuation characters.",
  aliases: ["Strip punctuation marks","Delete punctuation from text"],
  keywords: ["remove","punctuation"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Remove punctuation","input":{"kind":"text","text":"one! two?"},"expect":"one two"},{"prompt":"Strip punctuation marks"},{"prompt":"Delete punctuation from text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
