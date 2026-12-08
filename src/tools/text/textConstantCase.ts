import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textConstantCase",
  category: "Text",
  title: "CONSTANT_CASE text",
  description: "Join uppercase words with underscores.",
  aliases: ["Make constant case","Convert to screaming snake case"],
  keywords: ["constant","case","text"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"CONSTANT_CASE text","input":{"kind":"text","text":"hello world"},"expect":"HELLO_WORLD"},{"prompt":"Make constant case"},{"prompt":"Convert to screaming snake case"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
