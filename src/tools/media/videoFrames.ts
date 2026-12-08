import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "videoFrames",
  category: "Media",
  title: "Video to frames",
  description: "Export evenly spaced PNG frames, up to the chosen limit.",
  aliases: ["Extract video frames as PNG","Split video into still images"],
  keywords: ["video","frames"],
  input: "video",
  output: "images",
  fields: {"fps":{"type":"number","label":"Frames per second","min":1,"max":12,"default":1},"count":{"type":"number","label":"Maximum frames","min":1,"max":24,"default":8}},
  examples: [{"prompt":"Video to frames"},{"prompt":"Extract video frames as PNG"},{"prompt":"Split video into still images"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
