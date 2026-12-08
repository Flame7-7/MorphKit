import { preset } from "../shared/catalog-options";
import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imagePreset",
  category: "Images",
  title: "Resize image to a preset",
  description: "Fit or crop an image to the selected social, favicon, or paper size.",
  aliases: ["Resize for Instagram","Make a YouTube-size thumbnail"],
  keywords: ["resize","image","preset"],
  input: "images",
  output: "images",
  fields: {"preset":{"type":"select","label":"Preset","values":["Instagram square","Instagram story","YouTube thumbnail","Open Graph","A4 portrait","Favicon"],"default":"Instagram square"},"fit":{"type":"select","label":"Fit","values":["cover","contain"],"default":"cover"}},
  parseOptions: preset,
  patterns: [/\b(?:resize|make|size|crop)\b.*\b(?:instagram|youtube|open graph|og|favicon)\b/i],
  examples: [{"prompt":"Resize image to a preset"},{"prompt":"Resize for Instagram"},{"prompt":"Make a YouTube-size thumbnail"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
