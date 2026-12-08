import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textCollapseSpaces",
  category: "Text",
  title: "Collapse spaces",
  description: "Replace adjacent spaces and tabs with one space.",
  aliases: ["Replace multiple spaces","Squeeze horizontal whitespace"],
  keywords: ["collapse","spaces"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Collapse spaces","input":{"kind":"text","text":"one   two"},"expect":"one two"},{"prompt":"Replace multiple spaces"},{"prompt":"Squeeze horizontal whitespace"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
