import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcTaxExclusive",
  category: "Numbers & Calculators",
  title: "Remove sales tax",
  description: "Enter the tax-inclusive price followed by the tax percentage.",
  aliases: ["Price before GST","Find VAT-exclusive price"],
  keywords: ["remove","sales","tax"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Remove sales tax","input":{"kind":"text","text":"118 18"},"expect":"100"},{"prompt":"Price before GST"},{"prompt":"Find VAT-exclusive price"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
