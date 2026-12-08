import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcRange",
  category: "Numbers & Calculators",
  title: "Range of numbers",
  description: "Subtract the smallest value from the largest.",
  aliases: ["Difference between min and max","Find the numerical spread"],
  keywords: ["range","numbers"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Range of numbers","input":{"kind":"text","text":"2 4 9"},"expect":"7"},{"prompt":"Difference between min and max"},{"prompt":"Find the numerical spread"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
