import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textPascalCase",
  category: "Text",
  title: "PascalCase text",
  description: "Join capitalized words into an identifier.",
  aliases: ["Make Pascal case","Convert to upper camel case"],
  keywords: ["pascalcase","text"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"PascalCase text","input":{"kind":"text","text":"hello world"},"expect":"HelloWorld"},{"prompt":"Make Pascal case"},{"prompt":"Convert to upper camel case"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
