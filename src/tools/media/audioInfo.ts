import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "audioInfo",
  category: "Media",
  title: "Audio information",
  description: "Show playback duration, size, and browser-readable media type.",
  aliases: ["Show audio duration and size","Inspect audio metadata"],
  keywords: ["audio","information"],
  input: "audio",
  output: "text",
  fields: {},
  examples: [{"prompt":"Audio information"},{"prompt":"Show audio duration and size"},{"prompt":"Inspect audio metadata"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
