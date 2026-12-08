import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "dateAge",
  category: "Numbers & Calculators",
  title: "Age calculator",
  description: "Enter a birth date and optionally a comparison date as YYYY-MM-DD.",
  aliases: ["Years since a date of birth","Compute age in years"],
  keywords: ["age","calculator"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Age calculator","input":{"kind":"text","text":"2000-05-17 2025-05-16"},"expect":"24 years"},{"prompt":"Years since a date of birth"},{"prompt":"Compute age in years"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
