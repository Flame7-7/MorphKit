import { speedPercent } from "../shared/catalog-options";
import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "videoSpeed",
  category: "Media",
  title: "Change video speed",
  description: "Change video speed between half and double speed.",
  aliases: ["Speed up video","Slow down a video"],
  keywords: ["change","video","speed"],
  input: "video",
  output: "video",
  fields: {"speed":{"type":"number","label":"Speed (%)","min":50,"max":200,"default":125}},
  parseOptions: speedPercent,
  patterns: [/\b(?:speed up|slow down|change (?:the )?speed)\b.*\bvideo\b|\bvideo\b.*\b(?:speed|playback)\b/i],
  examples: [{"prompt":"Change video speed"},{"prompt":"Speed up video"},{"prompt":"Slow down a video"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
