import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textSortLength",
  category: "Text",
  title: "Sort lines by length",
  description: "Order lines shortest to longest.",
  aliases: ["Shortest lines first","Order lines by character length"],
  keywords: ["sort","lines","length"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Sort lines by length","input":{"kind":"text","text":"long\nx\nmid"},"expect":"x\nmid\nlong"},{"prompt":"Shortest lines first"},{"prompt":"Order lines by character length"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
