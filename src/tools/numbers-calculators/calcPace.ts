import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcPace",
  category: "Numbers & Calculators",
  title: "Running pace",
  description: "Enter total minutes followed by kilometers.",
  aliases: ["Pace per kilometer","Running time per km"],
  keywords: ["running","pace"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Running pace","input":{"kind":"text","text":"25 5"},"expect":"5:00 min/km"},{"prompt":"Pace per kilometer"},{"prompt":"Running time per km"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
