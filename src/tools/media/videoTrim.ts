import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { video as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"videoTrim","category":"Media","title":"Trim video","description":"Export the time range between a start and an end in seconds.","icon":"Scissors",
  aliases: ["Trim video from 2s to 6s","Cut this video"], keywords: ["trim","video"],
  input: "video", output: "video", fields: {"start":{"type":"number","label":"Start (seconds)","min":0,"max":600,"default":0},"end":{"type":"number","label":"End (seconds)","min":1,"max":600,"default":10}},
  patterns: [/\b(?:trim|clip|cut)\b/i],
  context: /\b(?:videos?|mp4|webm|mov|mkv|avi|m4v|gif)\b/i,
  parseOptions: parseOptions.videoTrim,
  execution: "page",
  examples: [{"prompt":"Trim video"},{"prompt":"Trim video from 2s to 6s"},{"prompt":"Cut this video"}],
});
