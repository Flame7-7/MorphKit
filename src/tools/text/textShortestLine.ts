import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textShortestLine",
  category: "Text",
  title: "Shortest line",
  description: "Find the first line with the least length.",
  aliases: ["Find the shortest line","Show the line with fewest characters"],
  keywords: ["shortest","line"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Shortest line","input":{"kind":"text","text":"longer\nx"},"expect":"x"},{"prompt":"Find the shortest line"},{"prompt":"Show the line with fewest characters"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
