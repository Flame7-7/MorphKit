import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageCaption",
  category: "Images",
  title: "Add image caption",
  description: "Draw a caption below the image.",
  aliases: ["Caption a photo","Write text below a picture"],
  keywords: ["add","image","caption"],
  input: "images",
  output: "images",
  fields: {"text":{"type":"text","label":"Caption","max":120,"default":"A photo caption"}},
  examples: [{"prompt":"Add image caption"},{"prompt":"Caption a photo"},{"prompt":"Write text below a picture"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
