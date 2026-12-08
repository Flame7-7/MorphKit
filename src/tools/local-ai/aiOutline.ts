import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "aiOutline",
  category: "Local AI",
  title: "Outline text with local AI",
  description: "Group key points into a short outline. WebGPU and an approximately 870 MB model download on first use.",
  aliases: ["Make a structured AI outline","Outline this passage with AI"],
  keywords: ["outline","text","with","local"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Outline text with local AI"},{"prompt":"Make a structured AI outline"},{"prompt":"Outline this passage with AI"}],
  execution: "page",
});

export const run: RunTool = async (step, data, context) => (await import("../../lib/local-ai-tools")).run(step, data, context);
