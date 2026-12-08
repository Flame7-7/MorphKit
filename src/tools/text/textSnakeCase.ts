import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textSnakeCase",
  category: "Text",
  title: "snake_case text",
  description: "Join lowercase words with underscores.",
  aliases: ["Make snake case","Join words with underscores"],
  keywords: ["snake","case","text"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"snake_case text","input":{"kind":"text","text":"Hello World"},"expect":"hello_world"},{"prompt":"Make snake case"},{"prompt":"Join words with underscores"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
