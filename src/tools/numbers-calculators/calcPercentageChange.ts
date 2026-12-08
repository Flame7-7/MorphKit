import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcPercentageChange",
  category: "Numbers & Calculators",
  title: "Percentage change",
  description: "Enter the old value followed by the new value.",
  aliases: ["Find relative change","Calculate percent increase"],
  keywords: ["percentage","change"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Percentage change","input":{"kind":"text","text":"100 85"},"expect":"-15%"},{"prompt":"Find relative change"},{"prompt":"Calculate percent increase"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
