import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "videoReverse",
  category: "Media",
  title: "Reverse video",
  description: "Reverse playback of the first 30 seconds.",
  aliases: ["Play a video backwards","Reverse a video clip"],
  keywords: ["reverse","video"],
  input: "video",
  output: "video",
  fields: {},
  examples: [{"prompt":"Reverse video"},{"prompt":"Play a video backwards"},{"prompt":"Reverse a video clip"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
