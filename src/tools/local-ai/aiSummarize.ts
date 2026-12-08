import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "aiSummarize",
  category: "Local AI",
  title: "Summarize text with local AI",
  description: "Summarize key points from a passage. WebGPU and an approximately 870 MB model download on first use.",
  aliases: ["Briefly summarize this passage","Make a concise AI summary"],
  keywords: ["summarize","text","with","local"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Summarize text with local AI"},{"prompt":"Briefly summarize this passage"},{"prompt":"Make a concise AI summary"}],
  execution: "page",
});

export const run: RunTool = async (step, data, context) => (await import("../../lib/local-ai-tools")).run(step, data, context);
