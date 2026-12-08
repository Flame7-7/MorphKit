import { cropPercent } from "../shared/catalog-options";
import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "videoCrop",
  category: "Media",
  title: "Crop video",
  description: "Crop centered width and height by the chosen percentage.",
  aliases: ["Crop the center of a video","Trim video borders"],
  keywords: ["crop","video"],
  input: "video",
  output: "video",
  fields: {"percent":{"type":"number","label":"Frame to keep (%)","min":10,"max":100,"default":80}},
  parseOptions: cropPercent,
  patterns: [/\bcrop\b.*\bvideo\b/i],
  examples: [{"prompt":"Crop video"},{"prompt":"Crop the center of a video"},{"prompt":"Trim video borders"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
