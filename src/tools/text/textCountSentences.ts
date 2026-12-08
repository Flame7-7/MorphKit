import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textCountSentences",
  category: "Text",
  title: "Count sentences",
  description: "Count sentence segments in English text.",
  aliases: ["Get the sentence count","How many sentences"],
  keywords: ["count","sentences"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Count sentences","input":{"kind":"text","text":"Hello. Hi!"},"expect":"2"},{"prompt":"Get the sentence count"},{"prompt":"How many sentences"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
