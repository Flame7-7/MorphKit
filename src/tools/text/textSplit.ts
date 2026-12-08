import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textSplit",
  category: "Text",
  title: "Split text by delimiter",
  description: "Split the text into lines at a literal delimiter.",
  aliases: ["Split comma-separated text","Put delimited values on separate lines"],
  keywords: ["split","text","delimiter"],
  input: "text",
  output: "text",
  fields: {"delimiter":{"type":"text","label":"Delimiter","max":20,"preserveWhitespace":true,"default":","}},
  examples: [{"prompt":"Split text by delimiter","input":{"kind":"text","text":"a,b,c"},"expect":"a\nb\nc"},{"prompt":"Split comma-separated text"},{"prompt":"Put delimited values on separate lines"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
