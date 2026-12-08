import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "videoSpeed",
  category: "Media",
  title: "Change video speed",
  description: "Change video speed between half and double speed.",
  aliases: ["Speed up video","Slow down a video"],
  keywords: ["change","video","speed"],
  input: "video",
  output: "video",
  fields: {"speed":{"type":"number","label":"Speed (%)","min":50,"max":200,"default":125}},
  examples: [{"prompt":"Change video speed"},{"prompt":"Speed up video"},{"prompt":"Slow down a video"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
