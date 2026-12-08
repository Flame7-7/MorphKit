import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "hashFiles",
  category: "Files",
  title: "Hash files",
  description: "Calculate a SHA-256 checksum for each file.",
  aliases: ["SHA256 checksums for files","Get file digests"],
  keywords: ["hash","files"],
  input: "files",
  output: "text",
  fields: {},
  examples: [{"prompt":"Hash files"},{"prompt":"SHA256 checksums for files"},{"prompt":"Get file digests"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-files")).run(step, data);
