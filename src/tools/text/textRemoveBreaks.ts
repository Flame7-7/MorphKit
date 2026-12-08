import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textRemoveBreaks",
  category: "Text",
  title: "Remove line breaks",
  description: "Replace line breaks with single spaces.",
  aliases: ["Replace newlines with spaces","Flatten paragraph breaks"],
  keywords: ["remove","line","breaks"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Remove line breaks","input":{"kind":"text","text":"one\ntwo"},"expect":"one two"},{"prompt":"Replace newlines with spaces"},{"prompt":"Flatten paragraph breaks"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
