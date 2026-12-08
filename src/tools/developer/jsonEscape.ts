import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jsonEscape",
  category: "Developer",
  title: "Escape JSON string",
  description: "Turn plain text into a JSON string literal.",
  aliases: ["Quote text as JSON","Make a JSON string literal"],
  keywords: ["escape","json","string"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Escape JSON string","input":{"kind":"text","text":"hello"},"expect":"\"hello\""},{"prompt":"Quote text as JSON"},{"prompt":"Make a JSON string literal"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
