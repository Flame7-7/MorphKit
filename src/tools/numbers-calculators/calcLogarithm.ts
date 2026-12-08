import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcLogarithm",
  category: "Numbers & Calculators",
  title: "Logarithm calculator",
  description: "Enter a positive value followed by a positive base other than one.",
  aliases: ["Compute logarithm with base","Log of a number"],
  keywords: ["logarithm","calculator"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Logarithm calculator","input":{"kind":"text","text":"81 3"},"expect":"4"},{"prompt":"Compute logarithm with base"},{"prompt":"Log of a number"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
