import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcFibonacci",
  category: "Numbers & Calculators",
  title: "Fibonacci number",
  description: "Enter the zero-based Fibonacci index.",
  aliases: ["Find Fibonacci term","Calculate the nth Fibonacci"],
  keywords: ["fibonacci","number"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Fibonacci number","input":{"kind":"text","text":"10"},"expect":"55"},{"prompt":"Find Fibonacci term"},{"prompt":"Calculate the nth Fibonacci"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
