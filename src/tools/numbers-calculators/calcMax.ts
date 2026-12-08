import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcMax",
  category: "Numbers & Calculators",
  title: "Maximum number",
  description: "Find the largest input number.",
  aliases: ["Find the largest value","Highest number in a list"],
  keywords: ["maximum","number"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Maximum number","input":{"kind":"text","text":"2 4 9"},"expect":"9"},{"prompt":"Find the largest value"},{"prompt":"Highest number in a list"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
