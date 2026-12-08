import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "base64ToImage",
  category: "Images",
  title: "Base64 data URL to image",
  description: "Convert a Base64 image data URL to a downloadable image.",
  aliases: ["Decode image data URL","Save an image from Base64"],
  keywords: ["base64","data","url","image"],
  input: "text",
  output: "images",
  fields: {},
  examples: [{"prompt":"Base64 data URL to image"},{"prompt":"Decode image data URL"},{"prompt":"Save an image from Base64"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-compositions")).run(step, data);
