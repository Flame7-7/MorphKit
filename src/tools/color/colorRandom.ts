import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorRandom",
  category: "Color",
  title: "Random HEX color",
  description: "Generate one random HEX color.",
  aliases: ["Generate a random color","Pick a random color swatch"],
  keywords: ["random","hex","color"],
  input: "none",
  output: "text",
  fields: {},
  examples: [{"prompt":"Random HEX color"},{"prompt":"Generate a random color"},{"prompt":"Pick a random color swatch"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
