import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textQuote",
  category: "Text",
  title: "Quote lines",
  description: "Prefix lines with the Markdown blockquote marker.",
  aliases: ["Make Markdown blockquotes","Block quote every line"],
  keywords: ["quote","lines"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Quote lines","input":{"kind":"text","text":"hello"},"expect":"> hello"},{"prompt":"Make Markdown blockquotes"},{"prompt":"Block quote every line"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
