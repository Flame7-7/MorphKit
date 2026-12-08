import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textCountCharacters",
  category: "Text",
  title: "Character count",
  description: "Count visible Unicode graphemes.",
  aliases: ["Count text characters","How many characters"],
  keywords: ["character","count"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Character count","input":{"kind":"text","text":"a🙂b"},"expect":"3"},{"prompt":"Count text characters"},{"prompt":"How many characters"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
