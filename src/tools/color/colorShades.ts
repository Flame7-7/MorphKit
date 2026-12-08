import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "colorShades",
  category: "Color",
  title: "Color shades and tints",
  description: "Make nine steps across the lightness range for a chosen color.",
  aliases: ["Make color shades","Lightness steps for a color"],
  keywords: ["color","shades","and","tints"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Color shades and tints"},{"prompt":"Make color shades"},{"prompt":"Lightness steps for a color"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
