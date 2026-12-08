import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "csvToMarkdown",
  category: "Developer",
  title: "CSV to Markdown table",
  description: "Create a Markdown pipe table from CSV rows.",
  aliases: ["Make a Markdown table from CSV","Print CSV as a pipe table"],
  keywords: ["csv","markdown","table"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"CSV to Markdown table"},{"prompt":"Make a Markdown table from CSV"},{"prompt":"Print CSV as a pipe table"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
