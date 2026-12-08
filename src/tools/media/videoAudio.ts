import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { audio as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"videoAudio","category":"Media","title":"Extract audio","description":"Extract a video's audio as an MP3 or WAV file.","icon":"AudioLines",
  aliases: ["Extract audio as WAV","Convert video to MP3"], keywords: ["extract","audio"],
  input: "video", output: "audio", fields: {"format":{"type":"select","label":"Audio format","values":["mp3","wav"],"default":"mp3"}},
  patterns: [/\b(?:extract|rip|pull|save)\b.*\baudio\b|\bvideo\b.*\b(?:to|as)\s+(?:mp3|wav)\b/i],
  parseOptions: parseOptions.videoAudio,
  execution: "page",
  examples: [{"prompt":"Extract audio"},{"prompt":"Extract audio as WAV"},{"prompt":"Convert video to MP3"}],
});
