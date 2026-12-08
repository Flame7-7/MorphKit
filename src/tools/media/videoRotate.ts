import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "videoRotate",
  category: "Media",
  title: "Rotate video",
  description: "Rotate the video clockwise in 90-degree increments.",
  aliases: ["Turn video 90 degrees","Change video orientation"],
  keywords: ["rotate","video"],
  input: "video",
  output: "video",
  fields: {"rotation":{"type":"select","label":"Rotation","values":["90","180","270"],"default":"90"}},
  examples: [{"prompt":"Rotate video"},{"prompt":"Turn video 90 degrees"},{"prompt":"Change video orientation"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
