import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcDistance",
  category: "Numbers & Calculators",
  title: "Calculate travel distance",
  description: "Enter speed followed by time in matching units.",
  aliases: ["Distance from speed and time","Multiply speed by duration"],
  keywords: ["calculate","travel","distance"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Calculate travel distance","input":{"kind":"text","text":"50 3"},"expect":"150"},{"prompt":"Distance from speed and time"},{"prompt":"Multiply speed by duration"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
