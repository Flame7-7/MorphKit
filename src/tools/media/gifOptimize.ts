import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "gifOptimize",
  category: "Media",
  title: "Optimize GIF",
  description: "Re-encode an animated GIF with a smaller width and frame rate. Small GIFs may grow.",
  aliases: ["Compress animated GIF","Reduce GIF size"],
  keywords: ["optimize","gif"],
  input: "video",
  output: "video",
  fields: {"width":{"type":"number","label":"Maximum width","min":16,"max":960,"default":480},"fps":{"type":"number","label":"Frames per second","min":2,"max":30,"default":10}},
  examples: [{"prompt":"Optimize GIF"},{"prompt":"Compress animated GIF"},{"prompt":"Reduce GIF size"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
