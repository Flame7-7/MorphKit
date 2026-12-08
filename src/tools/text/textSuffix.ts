import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textSuffix",
  category: "Text",
  title: "Suffix lines",
  description: "Insert the same suffix at the end of each line.",
  aliases: ["Add a suffix to every line","Append line text"],
  keywords: ["suffix","lines"],
  input: "text",
  output: "text",
  fields: {"suffix":{"type":"text","label":"Suffix","max":80,"preserveWhitespace":true,"default":";"}},
  examples: [{"prompt":"Suffix lines","input":{"kind":"text","text":"a\nb"},"expect":"a;\nb;"},{"prompt":"Add a suffix to every line"},{"prompt":"Append line text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
