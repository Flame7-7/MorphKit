import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageRotate","category":"Images","title":"Rotate images","description":"Turn each image in 90-degree increments.","icon":"RotateCw",
  aliases: ["Rotate the image 90 degrees","Turn this photo counterclockwise"], keywords: ["rotate","images"],
  input: "images", output: "images", fields: {"rotation":{"type":"select","label":"Clockwise rotation","values":["90","180","270"],"default":"90"}},
  patterns: [/\b(?:rotate|turn)\b/i],
  exclude: /\b(?:to|as|into|pdfs?)\b/i,
  parseOptions: parseOptions.imageRotate,
  examples: [{"prompt":"Rotate images"},{"prompt":"Rotate the image 90 degrees"},{"prompt":"Turn this photo counterclockwise"}],
});
