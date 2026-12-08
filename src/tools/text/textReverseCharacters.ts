import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textReverseCharacters",
  category: "Text",
  title: "Reverse text characters",
  description: "Reverse by Unicode grapheme so emoji stay intact.",
  aliases: ["Reverse all characters","Write this text backwards"],
  keywords: ["reverse","text","characters"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Reverse text characters","input":{"kind":"text","text":"a🙂b"},"expect":"b🙂a"},{"prompt":"Reverse all characters"},{"prompt":"Write this text backwards"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
