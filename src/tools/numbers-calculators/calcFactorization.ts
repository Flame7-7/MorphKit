import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcFactorization",
  category: "Numbers & Calculators",
  title: "Prime factorization",
  description: "Break an integer into its prime factors.",
  aliases: ["Factor a number","Find prime factors"],
  keywords: ["prime","factorization"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Prime factorization","input":{"kind":"text","text":"60"},"expect":"2 × 2 × 3 × 5"},{"prompt":"Factor a number"},{"prompt":"Find prime factors"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
