import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcSimpleInterest",
  category: "Numbers & Calculators",
  title: "Simple interest",
  description: "Enter principal, annual interest percentage, and years.",
  aliases: ["Calculate simple interest","Noncompounding interest"],
  keywords: ["simple","interest"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Simple interest","input":{"kind":"text","text":"1000 5 2"},"expect":"100"},{"prompt":"Calculate simple interest"},{"prompt":"Noncompounding interest"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
