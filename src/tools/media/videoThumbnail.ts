import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "videoThumbnail",
  category: "Media",
  title: "Video thumbnail",
  description: "Export one PNG frame at a chosen timestamp.",
  aliases: ["Extract a still from video","Snapshot at time in video"],
  keywords: ["video","thumbnail"],
  input: "video",
  output: "images",
  fields: {"seconds":{"type":"number","label":"Timestamp (seconds)","min":0,"max":600,"default":0}},
  examples: [{"prompt":"Video thumbnail"},{"prompt":"Extract a still from video"},{"prompt":"Snapshot at time in video"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
