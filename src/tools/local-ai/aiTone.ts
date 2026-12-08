import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "aiTone",
  category: "Local AI",
  title: "Change tone with local AI",
  description: "Rewrite text in a selected tone. WebGPU and an approximately 870 MB model download on first use.",
  aliases: ["Rewrite in a different tone","AI change writing tone"],
  keywords: ["change","tone","with","local"],
  input: "text",
  output: "text",
  fields: {"tone":{"type":"select","label":"Tone","values":["professional","friendly","formal","concise"],"default":"professional"}},
  examples: [{"prompt":"Change tone with local AI"},{"prompt":"Rewrite in a different tone"},{"prompt":"AI change writing tone"}],
  execution: "page",
});

export const run: RunTool = async (step, data, context) => (await import("../../lib/local-ai-tools")).run(step, data, context);
