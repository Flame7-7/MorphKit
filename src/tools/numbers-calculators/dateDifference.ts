import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "dateDifference",
  category: "Numbers & Calculators",
  title: "Date difference",
  description: "Enter two YYYY-MM-DD dates. The result is the second minus the first.",
  aliases: ["Days between dates","Subtract two calendar dates"],
  keywords: ["date","difference"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Date difference","input":{"kind":"text","text":"2024-02-28 2024-03-01"},"expect":"2"},{"prompt":"Days between dates"},{"prompt":"Subtract two calendar dates"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
