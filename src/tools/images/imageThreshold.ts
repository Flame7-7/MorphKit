import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageThreshold",
  category: "Images",
  title: "Threshold image",
  description: "Compare luminance with a threshold to create a binary image.",
  aliases: ["Make a binary black and white image","Apply a cutoff to image pixels"],
  keywords: ["threshold","image"],
  input: "images",
  output: "images",
  fields: {"amount":{"type":"number","label":"Threshold","min":0,"max":255,"default":127}},
  examples: [{"prompt":"Threshold image"},{"prompt":"Make a binary black and white image"},{"prompt":"Apply a cutoff to image pixels"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
