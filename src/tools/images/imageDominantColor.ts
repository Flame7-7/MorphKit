import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageDominantColor",
  category: "Images",
  title: "Dominant color of image",
  description: "Find the most frequent color bucket in an image.",
  aliases: ["Find main color in photo","Extract dominant image color"],
  keywords: ["dominant","color","image"],
  input: "images",
  output: "text",
  fields: {},
  examples: [{"prompt":"Dominant color of image"},{"prompt":"Find main color in photo"},{"prompt":"Extract dominant image color"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/color-tools")).run(step, data);
