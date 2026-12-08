import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { image as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"imageCompress","category":"Images","title":"Compress images","description":"Adjust JPEG or WebP quality or set a maximum output size in KB.","icon":"Shrink",
  aliases: ["Make my photos smaller","Compress to 200KB"], keywords: ["compress","images"],
  input: "images", output: "images", fields: {"quality":{"type":"number","label":"Quality (%)","min":1,"max":100,"default":75},"targetKB":{"type":"number","label":"Target KB (optional)","min":1,"max":20000,"default":200,"optional":true}},
  patterns: [/\b(?:compress|shrink|smaller)\b/i],
  exclude: /\b(?:pdfs?|video|mp4|webm|avi|mkv)\b/i,
  parseOptions: parseOptions.imageCompress,
  examples: [{"prompt":"Compress images"},{"prompt":"Make my photos smaller"},{"prompt":"Compress to 200KB"}],
});
