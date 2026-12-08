import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcSum",
  category: "Numbers & Calculators",
  title: "Sum numbers",
  description: "Add the input numbers together.",
  aliases: ["Add a list of numbers","Total these values"],
  keywords: ["sum","numbers"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Sum numbers","input":{"kind":"text","text":"2 4 9"},"expect":"15"},{"prompt":"Add a list of numbers"},{"prompt":"Total these values"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
