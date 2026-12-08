import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "htmlEntitiesDecode",
  category: "Developer",
  title: "Decode HTML entities",
  description: "Decode numeric and common named HTML entities.",
  aliases: ["Unescape HTML characters","HTML entity decode"],
  keywords: ["decode","html","entities"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Decode HTML entities","input":{"kind":"text","text":"&lt;b&gt;"},"expect":"<b>"},{"prompt":"Unescape HTML characters"},{"prompt":"HTML entity decode"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
