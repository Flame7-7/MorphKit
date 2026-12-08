import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcTip",
  category: "Numbers & Calculators",
  title: "Tip calculator",
  description: "Enter the bill followed by the tip percentage.",
  aliases: ["Calculate a tip","Tip on a bill"],
  keywords: ["tip","calculator"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Tip calculator","input":{"kind":"text","text":"100 15"},"expect":"Tip: 15\nTotal: 115"},{"prompt":"Calculate a tip"},{"prompt":"Tip on a bill"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
