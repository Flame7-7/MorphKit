import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textStripHtml",
  category: "Text",
  title: "Strip HTML tags",
  description: "Remove tags, script blocks, and style blocks from markup.",
  aliases: ["Remove markup tags","Plain text from HTML"],
  keywords: ["strip","html","tags"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Strip HTML tags","input":{"kind":"text","text":"<b>hello</b>"},"expect":"hello"},{"prompt":"Remove markup tags"},{"prompt":"Plain text from HTML"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
