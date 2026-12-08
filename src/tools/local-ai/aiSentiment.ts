import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "aiSentiment",
  category: "Local AI",
  title: "Analyze sentiment with local AI",
  description: "Classify sentiment and explain it briefly. WebGPU and an approximately 870 MB model download on first use.",
  aliases: ["Classify sentiment locally","AI sentiment analysis"],
  keywords: ["analyze","sentiment","with","local"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Analyze sentiment with local AI"},{"prompt":"Classify sentiment locally"},{"prompt":"AI sentiment analysis"}],
  execution: "page",
});

export const run: RunTool = async (step, data, context) => (await import("../../lib/local-ai-tools")).run(step, data, context);
