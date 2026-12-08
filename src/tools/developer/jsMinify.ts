import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jsMinify",
  category: "Developer",
  title: "Minify JavaScript",
  description: "Print a compact version of parsed JavaScript.",
  aliases: ["Compact JS source","Shrink JavaScript source"],
  keywords: ["minify","javascript"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Minify JavaScript","input":{"kind":"text","text":"const x = 1;"},"expect":"const x=1;"},{"prompt":"Compact JS source"},{"prompt":"Shrink JavaScript source"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
