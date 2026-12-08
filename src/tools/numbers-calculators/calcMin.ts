import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcMin",
  category: "Numbers & Calculators",
  title: "Minimum number",
  description: "Find the smallest input number.",
  aliases: ["Find the smallest value","Lowest number in a list"],
  keywords: ["minimum","number"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Minimum number","input":{"kind":"text","text":"2 4 9"},"expect":"2"},{"prompt":"Find the smallest value"},{"prompt":"Lowest number in a list"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
