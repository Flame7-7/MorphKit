import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textReverseWords",
  category: "Text",
  title: "Reverse word order",
  description: "Reverse the order of words.",
  aliases: ["Reverse the words","Put the last word first"],
  keywords: ["reverse","word","order"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Reverse word order","input":{"kind":"text","text":"one two three"},"expect":"three two one"},{"prompt":"Reverse the words"},{"prompt":"Put the last word first"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
