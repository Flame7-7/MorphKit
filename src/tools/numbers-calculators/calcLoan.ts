import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcLoan",
  category: "Numbers & Calculators",
  title: "Monthly loan payment",
  description: "Enter principal, annual interest percentage, and the number of months.",
  aliases: ["EMI calculator","Calculate loan repayment"],
  keywords: ["monthly","loan","payment"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Monthly loan payment","input":{"kind":"text","text":"1200 0 12"},"expect":"100"},{"prompt":"EMI calculator"},{"prompt":"Calculate loan repayment"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
