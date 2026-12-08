import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "dateDaysUntil",
  category: "Numbers & Calculators",
  title: "Days until a date",
  description: "Enter a YYYY-MM-DD date to compare with today's UTC date.",
  aliases: ["Countdown in days","Number of days from today"],
  keywords: ["days","until","date"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Days until a date"},{"prompt":"Countdown in days"},{"prompt":"Number of days from today"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
