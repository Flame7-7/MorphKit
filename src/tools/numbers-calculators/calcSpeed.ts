import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcSpeed",
  category: "Numbers & Calculators",
  title: "Calculate travel speed",
  description: "Enter distance followed by time in matching units.",
  aliases: ["Speed from distance and time","Distance divided by duration"],
  keywords: ["calculate","travel","speed"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Calculate travel speed","input":{"kind":"text","text":"150 3"},"expect":"50"},{"prompt":"Speed from distance and time"},{"prompt":"Distance divided by duration"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
