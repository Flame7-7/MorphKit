import { defineTool } from "../types";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageGrayscale","category":"Images","title":"Grayscale images","description":"Remove color while preserving transparency.","icon":"Contrast",
  aliases: ["Make this black and white","Desaturate the image"], keywords: ["grayscale","images"],
  input: "images", output: "images", fields: {},
  patterns: [/\b(?:gr[ae]yscale|monochrome|desaturate|black\s+and\s+white)\b/i],
  examples: [{"prompt":"Grayscale images"},{"prompt":"Make this black and white"},{"prompt":"Desaturate the image"}],
});
