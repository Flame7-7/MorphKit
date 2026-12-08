import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textCamelCase",
  category: "Text",
  title: "camelCase text",
  description: "Join words with a lowercase first word and uppercase starts thereafter.",
  aliases: ["Make camel case","Convert a phrase to camelCase"],
  keywords: ["camelcase","text"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"camelCase text","input":{"kind":"text","text":"Hello world"},"expect":"helloWorld"},{"prompt":"Make camel case"},{"prompt":"Convert a phrase to camelCase"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
