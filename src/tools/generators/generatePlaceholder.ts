import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generatePlaceholder",
  category: "Generators",
  title: "Generate placeholder image",
  description: "Make a PNG with a given width and height.",
  aliases: ["Make a placeholder PNG","Create an image sized WxH"],
  keywords: ["generate","placeholder","image"],
  input: "none",
  output: "images",
  fields: {"width":{"type":"number","label":"Width","min":16,"max":4096,"default":800},"height":{"type":"number","label":"Height","min":16,"max":4096,"default":450}},
  examples: [{"prompt":"Generate placeholder image"},{"prompt":"Make a placeholder PNG"},{"prompt":"Create an image sized WxH"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
