import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageStripMetadata",
  category: "Images",
  title: "Strip image EXIF",
  description: "Re-encode pixels as PNG without copying metadata.",
  aliases: ["Remove metadata from photo","Clean image metadata"],
  keywords: ["strip","image","exif"],
  input: "images",
  output: "images",
  fields: {},
  examples: [{"prompt":"Strip image EXIF"},{"prompt":"Remove metadata from photo"},{"prompt":"Clean image metadata"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
