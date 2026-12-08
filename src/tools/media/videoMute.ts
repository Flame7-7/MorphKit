import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "videoMute",
  category: "Media",
  title: "Mute video",
  description: "Export the picture as MP4 without its soundtrack.",
  aliases: ["Remove soundtrack from video","Make a silent video"],
  keywords: ["mute","video"],
  input: "video",
  output: "video",
  fields: {},
  examples: [{"prompt":"Mute video"},{"prompt":"Remove soundtrack from video"},{"prompt":"Make a silent video"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
