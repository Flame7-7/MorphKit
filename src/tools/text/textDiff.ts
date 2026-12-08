import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textDiff",
  category: "Text",
  title: "Text diff",
  description: "Compare line changes in two texts.",
  aliases: ["Compare two texts","Diff two strings"],
  keywords: ["text","diff"],
  input: "textPair",
  output: "text",
  fields: {},
  examples: [{"prompt":"Text diff","input":{"kind":"textPair","first":"one\nold","second":"one\nnew"},"expect":"  one\n- old\n+ new"},{"prompt":"Compare two texts"},{"prompt":"Diff two strings"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
