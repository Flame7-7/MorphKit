import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "htmlMinify",
  category: "Developer",
  title: "Minify HTML",
  description: "Remove comments and extra spacing around common block tags.",
  aliases: ["Compact HTML markup","Remove HTML formatting whitespace"],
  keywords: ["minify","html"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Minify HTML","input":{"kind":"text","text":"<div>x</div> <!-- note -->"},"expect":"<div>x</div> "},{"prompt":"Compact HTML markup"},{"prompt":"Remove HTML formatting whitespace"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
