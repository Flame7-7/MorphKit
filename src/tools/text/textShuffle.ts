import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textShuffle",
  category: "Text",
  title: "Shuffle lines",
  description: "Shuffle lines while keeping every line.",
  aliases: ["Mix lines randomly","Randomize line order"],
  keywords: ["shuffle","lines"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Shuffle lines","input":{"kind":"text","text":"alone"},"expect":"alone"},{"prompt":"Mix lines randomly"},{"prompt":"Randomize line order"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
