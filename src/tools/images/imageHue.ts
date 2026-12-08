import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageHue",
  category: "Images",
  title: "Rotate image hue",
  description: "Rotate image colors around the hue wheel.",
  aliases: ["Shift photo hue","Change hue of image colors"],
  keywords: ["rotate","image","hue"],
  input: "images",
  output: "images",
  fields: {"amount":{"type":"number","label":"Degrees","min":-360,"max":360,"default":45}},
  examples: [{"prompt":"Rotate image hue"},{"prompt":"Shift photo hue"},{"prompt":"Change hue of image colors"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
