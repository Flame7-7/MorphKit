import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcWhatPercent",
  category: "Numbers & Calculators",
  title: "What percent is X of Y",
  description: "Enter the part followed by the total.",
  aliases: ["Percent of total","Find the part as a percent"],
  keywords: ["what","percent"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"What percent is X of Y","input":{"kind":"text","text":"24 60"},"expect":"40%"},{"prompt":"Percent of total"},{"prompt":"Find the part as a percent"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
