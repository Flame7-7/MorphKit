import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcPercentageOf",
  category: "Numbers & Calculators",
  title: "Percentage of a number",
  description: "Enter a rate followed by the original value.",
  aliases: ["Find a percentage of a value","Calculate X percent of Y"],
  keywords: ["percentage","number"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Percentage of a number","input":{"kind":"text","text":"25 80"},"expect":"20"},{"prompt":"Find a percentage of a value"},{"prompt":"Calculate X percent of Y"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
