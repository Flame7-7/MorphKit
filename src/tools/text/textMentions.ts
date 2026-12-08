import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textMentions",
  category: "Text",
  title: "Extract mentions",
  description: "Find unique at-sign mentions.",
  aliases: ["Find @mentions","List unique usernames"],
  keywords: ["extract","mentions"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Extract mentions","input":{"kind":"text","text":"@ada @ada @grace"},"expect":"@ada\n@grace"},{"prompt":"Find @mentions"},{"prompt":"List unique usernames"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
