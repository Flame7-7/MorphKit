import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "cssMinify",
  category: "Developer",
  title: "Minify CSS",
  description: "Remove comments and redundant stylesheet whitespace.",
  aliases: ["Compact CSS","Shrink a stylesheet"],
  keywords: ["minify","css"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Minify CSS","input":{"kind":"text","text":"p { color: red; }"},"expect":"p{color:red;}"},{"prompt":"Compact CSS"},{"prompt":"Shrink a stylesheet"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
