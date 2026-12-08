import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textKebabCase",
  category: "Text",
  title: "kebab-case text",
  description: "Join lowercase words with hyphens.",
  aliases: ["Make kebab case","Join words with hyphens"],
  keywords: ["kebab","case","text"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"kebab-case text","input":{"kind":"text","text":"Hello World"},"expect":"hello-world"},{"prompt":"Make kebab case"},{"prompt":"Join words with hyphens"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
