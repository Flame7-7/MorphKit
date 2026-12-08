import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageConvert","category":"Images","title":"Convert images","description":"Export images as WebP, JPEG or PNG.",
  aliases: ["Convert JPEG to WebP","Save this picture as PNG"], keywords: ["convert","images"],
  input: "images", output: "images", fields: {"format":{"type":"select","label":"Format","values":["webp","jpeg","png"],"default":"webp"}},
  patterns: [/\b(?:to|as)\s+(?:a\s+)?(?:png|jpe?g|webp)\b|^(?:png|jpe?g|webp)$/i],
  parseOptions: parseOptions.imageConvert,
  examples: [{"prompt":"Convert images"},{"prompt":"Convert JPEG to WebP"},{"prompt":"Save this picture as PNG"}],
});
