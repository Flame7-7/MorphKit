import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateRandomDate",
  category: "Generators",
  title: "Generate random date",
  description: "Pick a date between two inclusive bounds.",
  aliases: ["Pick a calendar date","Random date in a range"],
  keywords: ["generate","random","date"],
  input: "none",
  output: "text",
  fields: {"start":{"type":"text","label":"From date","max":10,"default":"2026-01-01"},"end":{"type":"text","label":"To date","max":10,"default":"2026-12-31"}},
  examples: [{"prompt":"Generate random date"},{"prompt":"Pick a calendar date"},{"prompt":"Random date in a range"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
