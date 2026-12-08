import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcSquareRoot",
  category: "Numbers & Calculators",
  title: "Square root",
  description: "Enter a nonnegative number.",
  aliases: ["Calculate square root","Find the principal root"],
  keywords: ["square","root"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Square root","input":{"kind":"text","text":"81"},"expect":"9"},{"prompt":"Calculate square root"},{"prompt":"Find the principal root"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
