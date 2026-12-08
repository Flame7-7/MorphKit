import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "htmlToMarkdown",
  category: "Developer",
  title: "HTML to Markdown",
  description: "Convert common HTML element formatting to Markdown.",
  aliases: ["Convert markup to Markdown","Read HTML as Markdown text"],
  keywords: ["html","markdown"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"HTML to Markdown","input":{"kind":"text","text":"<strong>Hello</strong>"},"expect":"**Hello**"},{"prompt":"Convert markup to Markdown"},{"prompt":"Read HTML as Markdown text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
