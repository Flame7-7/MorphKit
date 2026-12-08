import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorHsl",
  category: "Color",
  title: "Convert color to HSL",
  description: "Show hue, saturation, and lightness.",
  aliases: ["RGB to HSL","HSL color converter"],
  keywords: ["convert","color","hsl"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Convert color to HSL","input":{"kind":"text","text":"#ff0000"},"expect":"hsl(0, 100%, 50%)"},{"prompt":"RGB to HSL"},{"prompt":"HSL color converter"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
