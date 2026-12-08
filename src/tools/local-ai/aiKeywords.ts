import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "aiKeywords",
  category: "Local AI",
  title: "Extract keywords with local AI",
  description: "Extract key phrases from a passage. WebGPU and an approximately 870 MB model download on first use.",
  aliases: ["Find important phrases with AI","List AI keywords"],
  keywords: ["extract","keywords","with","local"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Extract keywords with local AI"},{"prompt":"Find important phrases with AI"},{"prompt":"List AI keywords"}],
  execution: "page",
});

export const run: RunTool = async (step, data, context) => (await import("../../lib/local-ai-tools")).run(step, data, context);
