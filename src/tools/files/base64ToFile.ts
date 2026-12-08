import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "base64ToFile",
  category: "Files",
  title: "Decode Base64 to file",
  description: "Decode Base64 bytes into a downloadable file.",
  aliases: ["Base64 to file","Save decoded binary data"],
  keywords: ["decode","base64","file"],
  input: "text",
  output: "files",
  fields: {"name":{"type":"text","label":"Filename","max":120,"default":"result.bin"}},
  examples: [{"prompt":"Decode Base64 to file"},{"prompt":"Base64 to file"},{"prompt":"Save decoded binary data"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-files")).run(step, data);
