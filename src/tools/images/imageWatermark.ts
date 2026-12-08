import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageWatermark","category":"Images","title":"Add text watermark","description":"Stamp white text in the bottom-right corner.","icon":"Stamp",
  aliases: ["Add watermark 'MorphKit'","Stamp the image with “Draft”"], keywords: ["text","watermark"],
  input: "images", output: "images", fields: {"text":{"type":"text","label":"Watermark text","max":40,"default":"MorphKit"},"opacity":{"type":"number","label":"Opacity (%)","min":5,"max":100,"default":70}},
  patterns: [/\b(?:watermark|stamp)\b/i],
  parseOptions: parseOptions.imageWatermark,
  examples: [{"prompt":"Add text watermark"},{"prompt":"Add watermark 'MorphKit'"},{"prompt":"Stamp the image with “Draft”"}],
});
