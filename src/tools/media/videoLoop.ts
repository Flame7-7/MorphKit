import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "videoLoop",
  category: "Media",
  title: "Loop video",
  description: "Repeat the video content a chosen number of times in an MP4.",
  aliases: ["Repeat a video clip","Make a looped MP4"],
  keywords: ["loop","video"],
  input: "video",
  output: "video",
  fields: {"copies":{"type":"number","label":"Copies","min":2,"max":12,"default":3}},
  examples: [{"prompt":"Loop video"},{"prompt":"Repeat a video clip"},{"prompt":"Make a looped MP4"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
