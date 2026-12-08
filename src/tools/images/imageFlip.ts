import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageFlip","category":"Images","title":"Flip image","description":"Mirror pixels horizontally or vertically.","icon":"FlipHorizontal2",
  aliases: ["Mirror the photo","Flip it upside down"], keywords: ["flip","image"],
  input: "images", output: "images", fields: {"direction":{"type":"select","label":"Direction","values":["horizontal","vertical"],"default":"horizontal"}},
  patterns: [/\b(?:flip|mirror)\b/i],
  exclude: /\blines\b/i,
  parseOptions: parseOptions.imageFlip,
  examples: [{"prompt":"Flip image"},{"prompt":"Mirror the photo"},{"prompt":"Flip it upside down"}],
});
