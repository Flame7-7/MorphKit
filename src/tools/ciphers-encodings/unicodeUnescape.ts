import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unicodeUnescape",
  category: "Ciphers & Encodings",
  title: "Decode Unicode escapes",
  description: "Decode Unicode escapes using the input text.",
  aliases: ["Unicode unescape","Read escaped Unicode"],
  keywords: ["decode","unicode","escapes"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Decode Unicode escapes","input":{"kind":"text","text":"\\u0041"},"expect":"A"},{"prompt":"Unicode unescape"},{"prompt":"Read escaped Unicode"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
