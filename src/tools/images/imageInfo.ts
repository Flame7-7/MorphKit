import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageInfo",
  category: "Images",
  title: "Image information",
  description: "Report dimensions, byte size, and media type.",
  aliases: ["Show image dimensions","Inspect image dimensions and size"],
  keywords: ["image","information"],
  input: "images",
  output: "text",
  fields: {},
  examples: [{"prompt":"Image information"},{"prompt":"Show image dimensions"},{"prompt":"Inspect image dimensions and size"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
