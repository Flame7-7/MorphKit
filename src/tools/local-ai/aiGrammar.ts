import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "aiGrammar",
  category: "Local AI",
  title: "Fix grammar with local AI",
  description: "Correct spelling and grammar while preserving meaning. WebGPU and an approximately 870 MB model download on first use.",
  aliases: ["Correct grammar and spelling with AI","AI proofread this text"],
  keywords: ["fix","grammar","with","local"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Fix grammar with local AI"},{"prompt":"Correct grammar and spelling with AI"},{"prompt":"AI proofread this text"}],
  execution: "page",
});

export const run: RunTool = async (step, data, context) => (await import("../../lib/local-ai-tools")).run(step, data, context);
