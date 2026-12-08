import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageBase64",
  category: "Images",
  title: "Image to Base64 data URL",
  description: "Encode one image with its media type as a data URL.",
  aliases: ["Encode an image data URL","Write image as Base64 URL"],
  keywords: ["image","base64","data","url"],
  input: "images",
  output: "text",
  fields: {},
  examples: [{"prompt":"Image to Base64 data URL"},{"prompt":"Encode an image data URL"},{"prompt":"Write image as Base64 URL"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-compositions")).run(step, data);
