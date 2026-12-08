import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorImagePalette",
  category: "Color",
  title: "Palette from image",
  description: "Sample the most frequent colors in a photo.",
  aliases: ["Extract colors from a photo","Find common image colors"],
  keywords: ["palette","from","image"],
  input: "images",
  output: "text",
  fields: {"count":{"type":"number","label":"Colors","min":2,"max":12,"default":5}},
  examples: [{"prompt":"Palette from image"},{"prompt":"Extract colors from a photo"},{"prompt":"Find common image colors"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
