import { speedPercent } from "../shared/catalog-options";
import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "audioSpeed",
  category: "Media",
  title: "Change audio speed",
  description: "Change playback speed while retaining pitch.",
  aliases: ["Speed up audio","Slow down an audio file"],
  keywords: ["change","audio","speed"],
  input: "audio",
  output: "audio",
  fields: {"speed":{"type":"number","label":"Speed (%)","min":50,"max":200,"default":125}},
  parseOptions: speedPercent,
  patterns: [/\b(?:speed up|slow down|change (?:the )?speed)\b.*\baudio\b|\baudio\b.*\b(?:speed|playback)\b/i],
  examples: [{"prompt":"Change audio speed"},{"prompt":"Speed up audio"},{"prompt":"Slow down an audio file"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
