import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "md5",
  category: "Developer",
  title: "MD5 checksum",
  description: "Print an MD5 checksum for compatibility with legacy systems.",
  aliases: ["Calculate MD5","MD5 text digest"],
  keywords: ["md5","checksum"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"MD5 checksum","input":{"kind":"text","text":"abc"},"expect":"900150983cd24fb0d6963f7d28e17f72"},{"prompt":"Calculate MD5"},{"prompt":"MD5 text digest"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
