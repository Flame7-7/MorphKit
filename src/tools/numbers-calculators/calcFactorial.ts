import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcFactorial",
  category: "Numbers & Calculators",
  title: "Calculate factorial",
  description: "Compute n! exactly for integers from 0 to 1,000.",
  aliases: ["Factorial calculator","Multiply integers up to N"],
  keywords: ["calculate","factorial"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Calculate factorial","input":{"kind":"text","text":"10"},"expect":"3628800"},{"prompt":"Factorial calculator"},{"prompt":"Multiply integers up to N"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
