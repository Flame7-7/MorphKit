import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textCountLines",
  category: "Text",
  title: "Count lines",
  description: "Count lines separated by line breaks.",
  aliases: ["Get the line count","How many lines"],
  keywords: ["count","lines"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Count lines","input":{"kind":"text","text":"one\ntwo"},"expect":"2"},{"prompt":"Get the line count"},{"prompt":"How many lines"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
