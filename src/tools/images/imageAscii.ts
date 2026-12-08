import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageAscii",
  category: "Images",
  title: "Image to ASCII art",
  description: "Represent image luminance with text characters.",
  aliases: ["Turn a photo into text art","Draw an image with characters"],
  keywords: ["image","ascii","art"],
  input: "images",
  output: "text",
  fields: {"width":{"type":"number","label":"Columns","min":10,"max":220,"default":80}},
  examples: [{"prompt":"Image to ASCII art"},{"prompt":"Turn a photo into text art"},{"prompt":"Draw an image with characters"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
