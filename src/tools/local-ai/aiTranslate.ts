import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "aiTranslate",
  category: "Local AI",
  title: "Translate text with local AI",
  description: "Translate text into the selected language. WebGPU and an approximately 870 MB model download on first use.",
  aliases: ["AI translation in the browser","Translate this passage locally"],
  keywords: ["translate","text","with","local"],
  input: "text",
  output: "text",
  fields: {"language":{"type":"select","label":"Language","values":["English","Spanish","French","German","Hindi","Chinese","Japanese"],"default":"Spanish"}},
  examples: [{"prompt":"Translate text with local AI"},{"prompt":"AI translation in the browser"},{"prompt":"Translate this passage locally"}],
  execution: "page",
});

export const run: RunTool = async (step, data, context) => (await import("../../lib/local-ai-tools")).run(step, data, context);
