import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageTrimAlpha",
  category: "Images",
  title: "Trim transparent edges",
  description: "Crop to the bounding box of visible pixels.",
  aliases: ["Cut empty image borders","Crop out transparent margins"],
  keywords: ["trim","transparent","edges"],
  input: "images",
  output: "images",
  fields: {},
  examples: [{"prompt":"Trim transparent edges"},{"prompt":"Cut empty image borders"},{"prompt":"Crop out transparent margins"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
