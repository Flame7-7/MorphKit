import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageMeme",
  category: "Images",
  title: "Add meme text",
  description: "Draw outlined text over the photo.",
  aliases: ["Make a meme from a photo","Write big meme lettering"],
  keywords: ["add","meme","text"],
  input: "images",
  output: "images",
  fields: {"text":{"type":"text","label":"Meme text","max":80,"default":"WHEN IT WORKS"}},
  examples: [{"prompt":"Add meme text"},{"prompt":"Make a meme from a photo"},{"prompt":"Write big meme lettering"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
