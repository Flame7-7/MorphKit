import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jsonStats",
  category: "Developer",
  title: "JSON statistics",
  description: "Report the root type, item count, and UTF-8 length.",
  aliases: ["Summarize JSON structure","JSON byte count"],
  keywords: ["json","statistics"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"JSON statistics","input":{"kind":"text","text":"{}"},"expect":"Type: object\nTop-level items: 0\nUTF-8 bytes: 2"},{"prompt":"Summarize JSON structure"},{"prompt":"JSON byte count"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
