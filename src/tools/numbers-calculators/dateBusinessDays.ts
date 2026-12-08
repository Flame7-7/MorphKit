import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "dateBusinessDays",
  category: "Numbers & Calculators",
  title: "Business days",
  description: "Enter two YYYY-MM-DD dates. Counts weekdays after the first through the second date.",
  aliases: ["Count weekdays between dates","Working days between dates"],
  keywords: ["business","days"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Business days","input":{"kind":"text","text":"2024-01-05 2024-01-09"},"expect":"2"},{"prompt":"Count weekdays between dates"},{"prompt":"Working days between dates"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
