import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageIco",
  category: "Images",
  title: "Convert image to ICO",
  description: "Create a square Windows icon with a PNG image inside.",
  aliases: ["Convert PNG to ICO","Export a Windows icon"],
  keywords: ["convert","image","ico"],
  input: "images",
  output: "images",
  fields: {"size":{"type":"number","label":"Icon edge (px)","min":16,"max":256,"default":128}},
  examples: [{"prompt":"Convert image to ICO"},{"prompt":"Convert PNG to ICO"},{"prompt":"Export a Windows icon"}],
  patterns: [/\b(?:to|as)\s+(?:an?\s+)?ico\b/i],
  parseOptions: (clause): import("../types").Options => { const size = /\b(\d{2,3})\s*(?:px|pixels?)\b/i.exec(clause); return size ? { size: Number(size[1]) } : {}; },
});

export const run: RunTool = async (step, data) => (await import("../../lib/additional-image")).makeImage(step, data);
