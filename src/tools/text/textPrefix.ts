import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textPrefix",
  category: "Text",
  title: "Prefix lines",
  description: "Insert the same prefix before each line.",
  aliases: ["Add a prefix to every line","Prepend line text"],
  keywords: ["prefix","lines"],
  input: "text",
  output: "text",
  fields: {"prefix":{"type":"text","label":"Prefix","max":80,"preserveWhitespace":true,"default":"> "}},
  examples: [{"prompt":"Prefix lines","input":{"kind":"text","text":"a\nb"},"expect":"> a\n> b"},{"prompt":"Add a prefix to every line"},{"prompt":"Prepend line text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
