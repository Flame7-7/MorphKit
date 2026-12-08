import { defineTool } from "../types";
export { imageOcr as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageOcr","category":"Images","title":"Read text from images","description":"Recognize English text in images with OCR.","icon":"ScanText",
  aliases: ["OCR this image","Extract text from a screenshot"], keywords: ["read","text","from","images"],
  input: "images", output: "text", fields: {},
  patterns: [/\bocr\b|\b(?:extract|pull|read|recognize|recognise|copy|get|convert)\b.*\b(?:text|words)\b.*\b(?:images?|photos?|scans?|screenshots?)\b/i],
  exclude: /\bpdfs?\b/i,
  execution: "page",
  examples: [{"prompt":"Read text from images"},{"prompt":"OCR this image"},{"prompt":"Extract text from a screenshot"}],
});
