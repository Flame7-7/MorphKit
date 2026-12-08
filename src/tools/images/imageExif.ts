import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageExif",
  category: "Images",
  title: "View image EXIF",
  description: "Read common camera, datetime, and orientation fields from JPEG EXIF.",
  aliases: ["Read EXIF metadata","Show JPEG camera details"],
  keywords: ["view","image","exif"],
  input: "images",
  output: "text",
  fields: {},
  examples: [{"prompt":"View image EXIF"},{"prompt":"Read EXIF metadata"},{"prompt":"Show JPEG camera details"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-compositions")).run(step, data);
