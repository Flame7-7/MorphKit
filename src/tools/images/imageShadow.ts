import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageShadow",
  category: "Images",
  title: "Add image drop shadow",
  description: "Add rounded corners and a shadow on a larger canvas.",
  aliases: ["Put a shadow behind a photo","Shadow an image"],
  keywords: ["add","image","drop","shadow"],
  input: "images",
  output: "images",
  fields: {"padding":{"type":"number","label":"Padding (px)","min":1,"max":180,"default":24}},
  examples: [{"prompt":"Add image drop shadow"},{"prompt":"Put a shadow behind a photo"},{"prompt":"Shadow an image"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
