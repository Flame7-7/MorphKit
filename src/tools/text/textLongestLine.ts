import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textLongestLine",
  category: "Text",
  title: "Longest line",
  description: "Find the first line with the greatest length.",
  aliases: ["Find the longest line","Show the line with most characters"],
  keywords: ["longest","line"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Longest line","input":{"kind":"text","text":"longer\nx"},"expect":"longer"},{"prompt":"Find the longest line"},{"prompt":"Show the line with most characters"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
