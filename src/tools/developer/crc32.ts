import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "crc32",
  category: "Developer",
  title: "CRC-32 checksum",
  description: "Print the CRC-32 of the UTF-8 bytes.",
  aliases: ["Calculate CRC32","Check CRC32 of text"],
  keywords: ["crc","checksum"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"CRC-32 checksum","input":{"kind":"text","text":"123456789"},"expect":"cbf43926"},{"prompt":"Calculate CRC32"},{"prompt":"Check CRC32 of text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
