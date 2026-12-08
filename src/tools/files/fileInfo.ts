import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "fileInfo",
  category: "Files",
  title: "File information",
  description: "Display each file's name, MIME type, and byte size.",
  aliases: ["Show file size and type","Inspect file details"],
  keywords: ["file","information"],
  input: "files",
  output: "text",
  fields: {},
  examples: [{"prompt":"File information"},{"prompt":"Show file size and type"},{"prompt":"Inspect file details"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-files")).run(step, data);
