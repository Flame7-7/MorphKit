import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcMean",
  category: "Numbers & Calculators",
  title: "Average numbers",
  description: "Enter the numbers to average.",
  aliases: ["Calculate arithmetic mean","Find mean of values"],
  keywords: ["average","numbers"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Average numbers","input":{"kind":"text","text":"2 4 9"},"expect":"5"},{"prompt":"Calculate arithmetic mean"},{"prompt":"Find mean of values"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
