import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textHashtags",
  category: "Text",
  title: "Extract hashtags",
  description: "Find unique hashtag tokens.",
  aliases: ["Find hashtag tags","List unique hashtags"],
  keywords: ["extract","hashtags"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Extract hashtags","input":{"kind":"text","text":"#one #one #two"},"expect":"#one\n#two"},{"prompt":"Find hashtag tags"},{"prompt":"List unique hashtags"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
