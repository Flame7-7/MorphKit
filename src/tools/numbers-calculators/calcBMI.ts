import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcBMI",
  category: "Numbers & Calculators",
  title: "BMI calculator",
  description: "Enter weight in kilograms followed by height in metres.",
  aliases: ["Calculate body mass index","Body mass index"],
  keywords: ["bmi","calculator"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"BMI calculator","input":{"kind":"text","text":"64 1.6"},"expect":"25"},{"prompt":"Calculate body mass index"},{"prompt":"Body mass index"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
