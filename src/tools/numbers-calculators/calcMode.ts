import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcMode",
  category: "Numbers & Calculators",
  title: "Mode of numbers",
  description: "Find the most frequently repeated numbers.",
  aliases: ["Find most common value","Calculate statistical mode"],
  keywords: ["mode","numbers"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Mode of numbers","input":{"kind":"text","text":"2 1 2 2"},"expect":"2"},{"prompt":"Find most common value"},{"prompt":"Calculate statistical mode"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
