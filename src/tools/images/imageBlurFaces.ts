import { defineTool } from "../types";
export { faces as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageBlurFaces","category":"Images","title":"Blur faces","description":"Detect faces and blur the areas around them.","icon":"ScanFace",
  aliases: ["Pixelate faces","Blur all the faces in this photo"], keywords: ["blur","faces"],
  input: "images", output: "images", fields: {"strength":{"type":"number","label":"Blur radius","min":5,"max":80,"default":28}},
  patterns: [/\b(?:blur|pixelate|pixelize|censor)\b.*\bfaces?\b/i],
  execution: "page",
  examples: [{"prompt":"Blur faces"},{"prompt":"Pixelate faces"},{"prompt":"Blur all the faces in this photo"}],
});
