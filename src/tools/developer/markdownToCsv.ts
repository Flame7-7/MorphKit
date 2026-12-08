import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "markdownToCsv",
  category: "Developer",
  title: "Markdown table to CSV",
  description: "Convert a Markdown pipe table to CSV.",
  aliases: ["Export a pipe table as CSV","Read Markdown rows into CSV"],
  keywords: ["markdown","table","csv"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Markdown table to CSV"},{"prompt":"Export a pipe table as CSV"},{"prompt":"Read Markdown rows into CSV"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
