import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageSharpen",
  category: "Images",
  title: "Sharpen images",
  description: "Apply a sharpening kernel to the pixels.",
  aliases: ["Make photo details sharper","Sharpen the picture"],
  keywords: ["sharpen","images"],
  input: "images",
  output: "images",
  fields: {},
  examples: [{"prompt":"Sharpen images"},{"prompt":"Make photo details sharper"},{"prompt":"Sharpen the picture"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
