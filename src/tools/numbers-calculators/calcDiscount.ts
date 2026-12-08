import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcDiscount",
  category: "Numbers & Calculators",
  title: "Discount calculator",
  description: "Enter the price followed by the discount percentage.",
  aliases: ["Price after discount","Sale price after percent off"],
  keywords: ["discount","calculator"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Discount calculator","input":{"kind":"text","text":"80 25"},"expect":"60"},{"prompt":"Price after discount"},{"prompt":"Sale price after percent off"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
