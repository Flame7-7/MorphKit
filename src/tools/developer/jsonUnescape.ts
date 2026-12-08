import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jsonUnescape",
  category: "Developer",
  title: "Unescape JSON string",
  description: "Interpret the escape sequences in a JSON string.",
  aliases: ["Decode a JSON string","Read JSON string escapes"],
  keywords: ["unescape","json","string"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Unescape JSON string","input":{"kind":"text","text":"\"hello\""},"expect":"hello"},{"prompt":"Decode a JSON string"},{"prompt":"Read JSON string escapes"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
