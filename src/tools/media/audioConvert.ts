import { audioFormat } from "../shared/catalog-options";
import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "audioConvert",
  category: "Media",
  title: "Convert audio",
  description: "Convert audio to MP3 or WAV using the selected format.",
  aliases: ["Convert WAV to MP3","Convert MP3 to WAV"],
  keywords: ["convert","audio"],
  input: "audio",
  output: "audio",
  fields: {"format":{"type":"select","label":"Output format","values":["mp3","wav"],"default":"mp3"}},
  parseOptions: audioFormat,
  patterns: [/\b(?:convert|export)\b.*\b(?:audio|wav|mp3)\b.*\bto (?:wav|mp3)\b/i],
  examples: [{"prompt":"Convert audio"},{"prompt":"Convert WAV to MP3"},{"prompt":"Convert MP3 to WAV"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
