import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textRemoveAccents",
  category: "Text",
  title: "Remove accents",
  description: "Remove combining marks after Unicode decomposition.",
  aliases: ["Strip diacritics","Remove accent marks from letters"],
  keywords: ["remove","accents"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Remove accents","input":{"kind":"text","text":"São café"},"expect":"Sao cafe"},{"prompt":"Strip diacritics"},{"prompt":"Remove accent marks from letters"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extended-text")).run(step, data);
