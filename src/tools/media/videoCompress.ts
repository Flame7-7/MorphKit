import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { video as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"videoCompress","category":"Media","title":"Compress video","description":"Re-encode as MP4 at a smaller resolution and a chosen quality.","icon":"Shrink",
  aliases: ["Compress video to 720p","Make this video smaller"], keywords: ["compress","video"],
  input: "video", output: "video", fields: {"quality":{"type":"number","label":"Compression (CRF)","min":18,"max":40,"default":28},"height":{"type":"number","label":"Maximum height (px)","min":144,"max":2160,"default":720}},
  patterns: [/\b(?:compress|shrink|smaller)\b/i],
  context: /\b(?:videos?|mp4|webm|mov|mkv|avi|m4v|gif)\b/i,
  parseOptions: parseOptions.videoCompress,
  execution: "page",
  examples: [{"prompt":"Compress video"},{"prompt":"Compress video to 720p"},{"prompt":"Make this video smaller"}],
});
