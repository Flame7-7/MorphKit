import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageCrop","category":"Images","title":"Crop images","description":"Crop around a center point to a ratio such as 1:1 or 16:9.","icon":"Crop",
  aliases: ["Crop to square","Crop photo to 16:9"], keywords: ["crop","images"],
  input: "images", output: "images", fields: {"aspect":{"type":"text","label":"Aspect ratio","max":9,"default":"1:1"},"centerX":{"type":"number","label":"Horizontal center (%)","min":0,"max":100,"default":50},"centerY":{"type":"number","label":"Vertical center (%)","min":0,"max":100,"default":50}},
  patterns: [/\bcrop\b|\bmake\b.*\bsquare\b/i],
  parseOptions: parseOptions.imageCrop,
  examples: [{"prompt":"Crop images"},{"prompt":"Crop to square"},{"prompt":"Crop photo to 16:9"}],
});
