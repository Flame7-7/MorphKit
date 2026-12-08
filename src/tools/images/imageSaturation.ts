import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageSaturation",
  category: "Images",
  title: "Adjust image saturation",
  description: "Change the distance of colors from gray.",
  aliases: ["Saturate colors","Boost photo saturation"],
  keywords: ["adjust","image","saturation"],
  input: "images",
  output: "images",
  fields: {"amount":{"type":"number","label":"Saturation change (%)","min":-100,"max":250,"default":30}},
  examples: [{"prompt":"Adjust image saturation"},{"prompt":"Saturate colors"},{"prompt":"Boost photo saturation"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
