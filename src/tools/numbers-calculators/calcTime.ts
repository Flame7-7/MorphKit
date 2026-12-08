import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcTime",
  category: "Numbers & Calculators",
  title: "Calculate travel time",
  description: "Enter distance followed by speed in matching units.",
  aliases: ["Time from distance and speed","Distance divided by speed"],
  keywords: ["calculate","travel","time"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Calculate travel time","input":{"kind":"text","text":"150 50"},"expect":"3"},{"prompt":"Time from distance and speed"},{"prompt":"Distance divided by speed"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
