import { parseOptions } from "../shared/legacy-options";
import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "audioTrim",
  category: "Media",
  title: "Trim audio",
  description: "Keep a time range of an audio file and export WAV.",
  aliases: ["Clip audio by time","Cut an audio section"],
  keywords: ["trim","audio"],
  input: "audio",
  output: "audio",
  fields: {"start":{"type":"number","label":"Start (s)","min":0,"max":600,"default":0},"end":{"type":"number","label":"End (s)","min":1,"max":600,"default":10}},
  parseOptions: parseOptions.videoTrim,
  patterns: [/\b(?:trim|cut|clip)\b.*\baudio\b/i],
  examples: [{"prompt":"Trim audio"},{"prompt":"Clip audio by time"},{"prompt":"Cut an audio section"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
