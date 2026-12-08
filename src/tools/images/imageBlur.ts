import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageBlur",
  category: "Images",
  title: "Blur images",
  description: "Soften the whole image without changing its dimensions.",
  aliases: ["Blur it","Soften the photo"],
  keywords: ["blur","images"],
  input: "images",
  output: "images",
  fields: {"radius":{"type":"number","label":"Blur radius","min":2,"max":60,"default":8}},
  examples: [{"prompt":"Blur images"},{"prompt":"Blur it"},{"prompt":"Soften the photo"}],
  patterns: [/\b(?:blur|soften)\b/i],
});

export const run: RunTool = async (step, data) => (await import("../../lib/additional-image")).makeImage(step, data);
