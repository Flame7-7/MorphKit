import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateCoin",
  category: "Generators",
  title: "Flip a coin",
  description: "Randomly choose heads or tails.",
  aliases: ["Heads or tails","Simulate a coin toss"],
  keywords: ["flip","coin"],
  input: "none",
  output: "text",
  fields: {},
  examples: [{"prompt":"Flip a coin"},{"prompt":"Heads or tails"},{"prompt":"Simulate a coin toss"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
