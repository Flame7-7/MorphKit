import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textDotCase",
  category: "Text",
  title: "Dot case",
  description: "Join lowercase words with periods.",
  aliases: ["Make a dotted identifier","Join words with dots"],
  keywords: ["dot","case"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Dot case","input":{"kind":"text","text":"Hello world"},"expect":"hello.world"},{"prompt":"Make a dotted identifier"},{"prompt":"Join words with dots"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
