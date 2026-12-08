import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textSortDescending",
  category: "Text",
  title: "Sort lines Z–A",
  description: "Sort lines from Z to A.",
  aliases: ["Sort lines descending","Reverse alphabetical sort"],
  keywords: ["sort","lines"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Sort lines Z–A","input":{"kind":"text","text":"apple\ncherry\nbanana"},"expect":"cherry\nbanana\napple"},{"prompt":"Sort lines descending"},{"prompt":"Reverse alphabetical sort"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
