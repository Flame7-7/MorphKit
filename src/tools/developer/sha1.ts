import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "sha1",
  category: "Developer",
  title: "SHA-1 checksum",
  description: "Print the hexadecimal SHA-1 checksum of UTF-8 input.",
  aliases: ["Calculate SHA1","SHA-1 text digest"],
  keywords: ["sha","checksum"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"SHA-1 checksum","input":{"kind":"text","text":"abc"},"expect":"a9993e364706816aba3e25717850c26c9cd0d89d"},{"prompt":"Calculate SHA1"},{"prompt":"SHA-1 text digest"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
