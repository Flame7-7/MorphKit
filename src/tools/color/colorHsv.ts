import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorHsv",
  category: "Color",
  title: "Convert color to HSV",
  description: "Show hue, saturation, and value.",
  aliases: ["RGB to HSV","HSV color converter"],
  keywords: ["convert","color","hsv"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Convert color to HSV","input":{"kind":"text","text":"#ff0000"},"expect":"hsv(0, 100%, 100%)"},{"prompt":"RGB to HSV"},{"prompt":"HSV color converter"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
