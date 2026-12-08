import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "audioNormalize",
  category: "Media",
  title: "Normalize audio loudness",
  description: "Normalize audio to a selected loudness target and export WAV.",
  aliases: ["Loudness normalize a track","Set target LUFS"],
  keywords: ["normalize","audio","loudness"],
  input: "audio",
  output: "audio",
  fields: {"target":{"type":"number","label":"Target loudness (LUFS)","min":-32,"max":-8,"default":-16}},
  examples: [{"prompt":"Normalize audio loudness"},{"prompt":"Loudness normalize a track"},{"prompt":"Set target LUFS"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
