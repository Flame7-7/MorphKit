import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "dateWeekday",
  category: "Numbers & Calculators",
  title: "Weekday of a date",
  description: "Enter a date as YYYY-MM-DD.",
  aliases: ["What day of the week","Day name for a date"],
  keywords: ["weekday","date"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Weekday of a date","input":{"kind":"text","text":"2026-12-08"},"expect":"Tuesday"},{"prompt":"What day of the week"},{"prompt":"Day name for a date"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
