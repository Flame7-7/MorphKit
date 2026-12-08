import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textReadingTime",
  category: "Text",
  title: "Reading time",
  description: "Estimate reading time at 225 words per minute.",
  aliases: ["Estimate reading duration","Minutes to read text"],
  keywords: ["reading","time"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Reading time","input":{"kind":"text","text":"one two three"},"expect":"1 min"},{"prompt":"Estimate reading duration"},{"prompt":"Minutes to read text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
