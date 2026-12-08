import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcRatio",
  category: "Numbers & Calculators",
  title: "Simplify ratio",
  description: "Enter two positive integer terms.",
  aliases: ["Reduce a ratio","Find simplest ratio terms"],
  keywords: ["simplify","ratio"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Simplify ratio","input":{"kind":"text","text":"60 40"},"expect":"3:2"},{"prompt":"Reduce a ratio"},{"prompt":"Find simplest ratio terms"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
