import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "audioFade",
  category: "Media",
  title: "Fade audio",
  description: "Apply a fade at either end of a clip.",
  aliases: ["Fade in audio","Fade out a track"],
  keywords: ["fade","audio"],
  input: "audio",
  output: "audio",
  fields: {"direction":{"type":"select","label":"Fade direction","values":["in","out"],"default":"in"},"seconds":{"type":"number","label":"Duration (s)","min":1,"max":30,"default":3}},
  examples: [{"prompt":"Fade audio"},{"prompt":"Fade in audio"},{"prompt":"Fade out a track"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
