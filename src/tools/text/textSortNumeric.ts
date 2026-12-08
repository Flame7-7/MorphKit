import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textSortNumeric",
  category: "Text",
  title: "Sort lines numerically",
  description: "Sort numbers inside lines in natural numeric order.",
  aliases: ["Natural sort for numbered lines","Order numbered text"],
  keywords: ["sort","lines","numerically"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Sort lines numerically","input":{"kind":"text","text":"item10\nitem1\nitem2"},"expect":"item1\nitem2\nitem10"},{"prompt":"Natural sort for numbered lines"},{"prompt":"Order numbered text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
