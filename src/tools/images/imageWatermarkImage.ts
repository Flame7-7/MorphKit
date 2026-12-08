import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageWatermarkImage",
  category: "Images",
  title: "Add image watermark",
  description: "Use the first file as the image and the second as a bottom-right watermark.",
  aliases: ["Overlay a logo on an image","Stamp with a second image"],
  keywords: ["add","image","watermark"],
  input: "images",
  output: "images",
  fields: {"opacity":{"type":"number","label":"Opacity (%)","min":1,"max":100,"default":55}},
  examples: [{"prompt":"Add image watermark"},{"prompt":"Overlay a logo on an image"},{"prompt":"Stamp with a second image"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-compositions")).run(step, data);
