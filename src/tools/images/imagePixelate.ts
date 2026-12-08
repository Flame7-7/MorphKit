import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imagePixelate","category":"Images","title":"Pixelate image","description":"Replace detail with a mosaic of color blocks.","icon":"Grid2X2",
  aliases: ["Pixelize the picture","Turn it into a mosaic"], keywords: ["pixelate","image"],
  input: "images", output: "images", fields: {"size":{"type":"number","label":"Block size (px)","min":2,"max":100,"default":12}},
  patterns: [/\b(?:pixelate|pixelize|pixelation|mosaic)\b/i],
  exclude: /\bfaces?\b/i,
  parseOptions: parseOptions.imagePixelate,
  examples: [{"prompt":"Pixelate image"},{"prompt":"Pixelize the picture"},{"prompt":"Turn it into a mosaic"}],
});
