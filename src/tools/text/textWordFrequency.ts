import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textWordFrequency",
  category: "Text",
  title: "Word frequency",
  description: "List words and their counts, most frequent first.",
  aliases: ["Count each word","Word frequency table"],
  keywords: ["word","frequency"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Word frequency","input":{"kind":"text","text":"Banana apple banana"},"expect":"banana\t2\napple\t1"},{"prompt":"Count each word"},{"prompt":"Word frequency table"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
