import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "dateAddDays",
  category: "Numbers & Calculators",
  title: "Add days to a date",
  description: "Enter a YYYY-MM-DD date and signed number of days.",
  aliases: ["Shift a date by days","Subtract days from a date"],
  keywords: ["add","days","date"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Add days to a date","input":{"kind":"text","text":"2024-02-28 1"},"expect":"2024-02-29"},{"prompt":"Shift a date by days"},{"prompt":"Subtract days from a date"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
