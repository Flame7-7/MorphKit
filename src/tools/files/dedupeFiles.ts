import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "dedupeFiles",
  category: "Files",
  title: "Deduplicate files",
  description: "Keep the first copy of each unique file by SHA-256.",
  aliases: ["Delete duplicate copies from this batch","Find duplicate file hashes"],
  keywords: ["deduplicate","files"],
  input: "files",
  output: "files",
  fields: {},
  examples: [{"prompt":"Deduplicate files"},{"prompt":"Delete duplicate copies from this batch"},{"prompt":"Find duplicate file hashes"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-files")).run(step, data);
