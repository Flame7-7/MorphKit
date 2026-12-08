import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imagePadding",
  category: "Images",
  title: "Add image padding",
  description: "Extend the canvas with a chosen solid color.",
  aliases: ["Extend the image background","Give an image extra margins"],
  keywords: ["add","image","padding"],
  input: "images",
  output: "images",
  fields: {"padding":{"type":"number","label":"Padding (px)","min":1,"max":180,"default":24},"color":{"type":"text","label":"HEX color","max":7,"default":"#ffffff"}},
  examples: [{"prompt":"Add image padding"},{"prompt":"Extend the image background"},{"prompt":"Give an image extra margins"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
