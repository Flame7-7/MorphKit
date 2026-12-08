import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textRemoveDigits",
  category: "Text",
  title: "Remove digits",
  description: "Remove Unicode decimal digits.",
  aliases: ["Strip numbers from text","Delete numeral characters"],
  keywords: ["remove","digits"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Remove digits","input":{"kind":"text","text":"A2b1"},"expect":"Ab"},{"prompt":"Strip numbers from text"},{"prompt":"Delete numeral characters"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
