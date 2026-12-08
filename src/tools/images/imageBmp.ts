import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageBmp",
  category: "Images",
  title: "Export image to BMP",
  description: "Write a 24-bit uncompressed BMP.",
  aliases: ["Convert PNG to BMP","Save a bitmap image"],
  keywords: ["export","image","bmp"],
  input: "images",
  output: "images",
  fields: {},
  examples: [{"prompt":"Export image to BMP"},{"prompt":"Convert PNG to BMP"},{"prompt":"Save a bitmap image"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
