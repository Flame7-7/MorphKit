import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textSentenceCase",
  category: "Text",
  title: "Sentence case",
  description: "Capitalize sentence starts and lowercase the rest.",
  aliases: ["Capitalize each sentence","Fix sentence capitalization"],
  keywords: ["sentence","case"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Sentence case","input":{"kind":"text","text":"hELLO WORLD. hI!"},"expect":"Hello world. Hi!"},{"prompt":"Capitalize each sentence"},{"prompt":"Fix sentence capitalization"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
