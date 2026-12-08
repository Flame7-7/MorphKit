import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "htmlEntitiesEncode",
  category: "Developer",
  title: "Encode HTML entities",
  description: "Escape markup-sensitive characters as HTML entities.",
  aliases: ["Escape HTML special characters","HTML entity encode"],
  keywords: ["encode","html","entities"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Encode HTML entities","input":{"kind":"text","text":"<b>&"},"expect":"&lt;b&gt;&amp;"},{"prompt":"Escape HTML special characters"},{"prompt":"HTML entity encode"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
