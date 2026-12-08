import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageBorder",
  category: "Images",
  title: "Add a photo border",
  description: "Put a solid border around an image.",
  aliases: ["Frame image with a solid border","Outline the photo edges"],
  keywords: ["add","photo","border"],
  input: "images",
  output: "images",
  fields: {"padding":{"type":"number","label":"Padding (px)","min":1,"max":180,"default":24},"color":{"type":"text","label":"HEX color","max":7,"default":"#ffffff"}},
  examples: [{"prompt":"Add a photo border"},{"prompt":"Frame image with a solid border"},{"prompt":"Outline the photo edges"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
