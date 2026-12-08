import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcExpression",
  category: "Numbers & Calculators",
  title: "Expression calculator",
  description: "Use numbers, parentheses, and + − × ÷ % ^.",
  aliases: ["Evaluate arithmetic","Calculate a math expression"],
  keywords: ["expression","calculator"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Expression calculator","input":{"kind":"text","text":"2^3^2 + 3*(4-1)"},"expect":"521"},{"prompt":"Evaluate arithmetic"},{"prompt":"Calculate a math expression"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
