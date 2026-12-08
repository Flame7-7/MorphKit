import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "markdownToHtml",
  category: "Developer",
  title: "Markdown to HTML",
  description: "Convert Markdown to HTML source. The result stays plain text.",
  aliases: ["Render Markdown source as HTML","Convert Markdown into HTML text"],
  keywords: ["markdown","html"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Markdown to HTML","input":{"kind":"text","text":"# Hello"},"expect":"<h1>Hello</h1>\n"},{"prompt":"Render Markdown source as HTML"},{"prompt":"Convert Markdown into HTML text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
