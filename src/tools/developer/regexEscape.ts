import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "regexEscape",
  category: "Developer",
  title: "Escape regex",
  description: "Escape JavaScript regular-expression metacharacters.",
  aliases: ["Make literal regex text","Escape regular-expression characters"],
  keywords: ["escape","regex"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Escape regex","input":{"kind":"text","text":"a+b"},"expect":"a\\+b"},{"prompt":"Make literal regex text"},{"prompt":"Escape regular-expression characters"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
