import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "wordCloud",
  category: "Images",
  title: "Word cloud",
  description: "Draw the most frequent words from your text as a PNG.",
  aliases: ["Make a word cloud","Draw a word frequency cloud"],
  keywords: ["word","cloud"],
  input: "text",
  output: "images",
  fields: {},
  examples: [{"prompt":"Word cloud"},{"prompt":"Make a word cloud"},{"prompt":"Draw a word frequency cloud"}],
  patterns: [/\bword cloud\b/i],
});

export const run: RunTool = async (step, data) => (await import("../../lib/additional-image")).wordCloud(step, data);
