import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorRgb",
  category: "Color",
  title: "Convert color to RGB",
  description: "Show red, green, and blue channels.",
  aliases: ["HEX to RGB","RGB color converter"],
  keywords: ["convert","color","rgb"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Convert color to RGB","input":{"kind":"text","text":"#ff0000"},"expect":"rgb(255, 0, 0)"},{"prompt":"HEX to RGB"},{"prompt":"RGB color converter"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
