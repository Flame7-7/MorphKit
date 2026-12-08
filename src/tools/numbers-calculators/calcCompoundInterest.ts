import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcCompoundInterest",
  category: "Numbers & Calculators",
  title: "Compound interest",
  description: "Enter principal, annual interest percentage, and years. The result is interest earned.",
  aliases: ["Calculate compounding","Compound interest earned"],
  keywords: ["compound","interest"],
  input: "text",
  output: "text",
  fields: {"periods":{"type":"number","label":"Compounds per year","min":1,"max":365,"default":1}},
  examples: [{"prompt":"Compound interest","input":{"kind":"text","text":"100 10 2"},"expect":"21"},{"prompt":"Calculate compounding"},{"prompt":"Compound interest earned"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
