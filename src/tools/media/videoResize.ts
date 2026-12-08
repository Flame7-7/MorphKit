import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "videoResize",
  category: "Media",
  title: "Resize video",
  description: "Resize to a width with aspect ratio and even dimensions.",
  aliases: ["Change video width","Scale video dimensions"],
  keywords: ["resize","video"],
  input: "video",
  output: "video",
  fields: {"width":{"type":"number","label":"Width","min":16,"max":1920,"default":640}},
  examples: [{"prompt":"Resize video"},{"prompt":"Change video width"},{"prompt":"Scale video dimensions"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
