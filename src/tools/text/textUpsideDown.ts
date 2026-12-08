import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textUpsideDown",
  category: "Text",
  title: "Upside-down text",
  description: "Reverse text using upside-down forms for English letters.",
  aliases: ["Flip text upside down","Inverted letters"],
  keywords: ["upside","down","text"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Upside-down text","input":{"kind":"text","text":"ab"},"expect":"qɐ"},{"prompt":"Flip text upside down"},{"prompt":"Inverted letters"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
