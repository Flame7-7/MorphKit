import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorAnalogous",
  category: "Color",
  title: "Analogous colors",
  description: "Pair a color with neighboring hues at ±30°.",
  aliases: ["Neighbor colors on the hue wheel","Make an analogous palette"],
  keywords: ["analogous","colors"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Analogous colors"},{"prompt":"Neighbor colors on the hue wheel"},{"prompt":"Make an analogous palette"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
