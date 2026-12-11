import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageConvert","category":"Images","title":"Convert images","description":"Export images as WebP, JPEG, PNG or AVIF where supported.",
  aliases: ["Convert JPEG to WebP","Save this picture as PNG"], keywords: ["convert","images"],
  input: "images", output: "images", fields: {
    format: { type: "select", label: "Format", values: ["webp", "jpeg", "png", "avif"], default: "webp" },
    quality: { type: "number", label: "Quality (%)", min: 1, max: 100, default: 92, optional: true },
  },
  patterns: [/\b(?:to|as)\s+(?:a\s+)?(?:png|jpe?g|webp|avif)\b|^(?:png|jpe?g|webp|avif)$/i],
  parseOptions: parseOptions.imageConvert,
  examples: [{"prompt":"Convert images"},{"prompt":"Convert JPEG to WebP"},{"prompt":"Save this picture as PNG"}],
});
