import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorTailwind",
  category: "Color",
  title: "Nearest Tailwind color",
  description: "Compare a color with Tailwind's v3 500 swatches plus black and white.",
  aliases: ["Find a Tailwind swatch","Match my color to Tailwind"],
  keywords: ["nearest","tailwind","color"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Nearest Tailwind color"},{"prompt":"Find a Tailwind swatch"},{"prompt":"Match my color to Tailwind"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
