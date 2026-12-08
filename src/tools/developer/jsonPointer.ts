import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jsonPointer",
  category: "Developer",
  title: "JSON Pointer",
  description: "Read a field using a JSON Pointer path.",
  aliases: ["Read a JSON path","Extract JSON by pointer"],
  keywords: ["json","pointer"],
  input: "text",
  output: "text",
  fields: {"path":{"type":"text","label":"JSON Pointer","max":200,"default":"/value"}},
  examples: [{"prompt":"JSON Pointer"},{"prompt":"Read a JSON path"},{"prompt":"Extract JSON by pointer"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
