import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageUpscale2x",
  category: "Images",
  title: "Upscale image 2x",
  description: "Double both dimensions with resampling. No AI is used.",
  aliases: ["Double the image dimensions","Enlarge photo twofold"],
  keywords: ["upscale","image"],
  input: "images",
  output: "images",
  fields: {},
  examples: [{"prompt":"Upscale image 2x"},{"prompt":"Double the image dimensions"},{"prompt":"Enlarge photo twofold"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
