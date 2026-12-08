import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "videoInfo",
  category: "Media",
  title: "Video information",
  description: "Show dimensions, playback duration, size, and browser-readable media type.",
  aliases: ["Show video duration and size","Inspect video metadata"],
  keywords: ["video","information"],
  input: "video",
  output: "text",
  fields: {},
  examples: [{"prompt":"Video information"},{"prompt":"Show video duration and size"},{"prompt":"Inspect video metadata"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
