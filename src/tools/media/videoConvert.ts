import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { video as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"videoConvert","category":"Media","title":"Convert video","description":"Convert a video file to MP4, WebM, or an animated GIF.","icon":"Video",
  aliases: ["Convert video to GIF","Change video to WebM"], keywords: ["convert","video"],
  input: "video", output: "video", fields: {"format":{"type":"select","label":"Video format","values":["mp4","webm","gif"],"default":"mp4"}},
  patterns: [/\b(?:to|as|into)\s+(?:an?\s+)?(?:mp4|webm|gif)\b|\bconvert\b/i],
  context: /\b(?:videos?|mp4|webm|mov|mkv|avi|m4v|gif)\b/i,
  parseOptions: parseOptions.videoConvert,
  execution: "page",
  examples: [{"prompt":"Convert video"},{"prompt":"Convert video to GIF"},{"prompt":"Change video to WebM"}],
});
