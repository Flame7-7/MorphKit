import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcLCM",
  category: "Numbers & Calculators",
  title: "Least common multiple",
  description: "Enter two nonnegative integers.",
  aliases: ["LCM calculator","Smallest common multiple"],
  keywords: ["least","common","multiple"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Least common multiple","input":{"kind":"text","text":"12 18"},"expect":"36"},{"prompt":"LCM calculator"},{"prompt":"Smallest common multiple"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
