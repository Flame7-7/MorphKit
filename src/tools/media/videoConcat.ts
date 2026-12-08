import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "videoConcat",
  category: "Media",
  title: "Join video clips",
  description: "Join compatible video files with matching stream codecs.",
  aliases: ["Concatenate videos","Merge MP4 clips"],
  keywords: ["join","video","clips"],
  input: "video",
  output: "video",
  fields: {},
  examples: [{"prompt":"Join video clips"},{"prompt":"Concatenate videos"},{"prompt":"Merge MP4 clips"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
