import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorGradient",
  category: "Color",
  title: "CSS gradient generator",
  description: "Enter two colors and set an angle to generate CSS.",
  aliases: ["Make a two-color gradient","Create a CSS linear gradient"],
  keywords: ["css","gradient","generator"],
  input: "textPair",
  output: "text",
  fields: {"angle":{"type":"number","label":"Angle","min":0,"max":360,"default":90}},
  examples: [{"prompt":"CSS gradient generator","input":{"kind":"textPair","first":"#fff","second":"#000"},"expect":"linear-gradient(90deg, #ffffff, #000000)"},{"prompt":"Make a two-color gradient"},{"prompt":"Create a CSS linear gradient"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
