import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcTax",
  category: "Numbers & Calculators",
  title: "Add sales tax",
  description: "Enter the price followed by the tax percentage.",
  aliases: ["Add GST to price","Include VAT in a price"],
  keywords: ["add","sales","tax"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Add sales tax","input":{"kind":"text","text":"100 18"},"expect":"118"},{"prompt":"Add GST to price"},{"prompt":"Include VAT in a price"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
