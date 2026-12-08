import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcGCD",
  category: "Numbers & Calculators",
  title: "Greatest common divisor",
  description: "Enter two nonnegative integers.",
  aliases: ["GCD calculator","Highest common factor"],
  keywords: ["greatest","common","divisor"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Greatest common divisor","input":{"kind":"text","text":"24 36"},"expect":"12"},{"prompt":"GCD calculator"},{"prompt":"Highest common factor"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
