import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcMedian",
  category: "Numbers & Calculators",
  title: "Median of numbers",
  description: "Enter a list of numbers.",
  aliases: ["Find middle value","Calculate median"],
  keywords: ["median","numbers"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Median of numbers","input":{"kind":"text","text":"2 9 4 5"},"expect":"4.5"},{"prompt":"Find middle value"},{"prompt":"Calculate median"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
