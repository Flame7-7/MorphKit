import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcStdDev",
  category: "Numbers & Calculators",
  title: "Population standard deviation",
  description: "Calculate the population standard deviation.",
  aliases: ["Standard deviation calculator","Measure spread of numbers"],
  keywords: ["population","standard","deviation"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Population standard deviation","input":{"kind":"text","text":"2 2 6 6"},"expect":"2"},{"prompt":"Standard deviation calculator"},{"prompt":"Measure spread of numbers"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
