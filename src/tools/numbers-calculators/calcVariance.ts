import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcVariance",
  category: "Numbers & Calculators",
  title: "Population variance",
  description: "Calculate the mean squared deviation.",
  aliases: ["Variance of numbers","Calculate population variance"],
  keywords: ["population","variance"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Population variance","input":{"kind":"text","text":"2 2 6 6"},"expect":"4"},{"prompt":"Variance of numbers"},{"prompt":"Calculate population variance"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
