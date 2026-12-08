import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unicodeEscape",
  category: "Ciphers & Encodings",
  title: "Unicode escape text",
  description: "Unicode escape text using the input text.",
  aliases: ["Encode Unicode escapes","Show Unicode code escapes"],
  keywords: ["unicode","escape","text"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Unicode escape text","input":{"kind":"text","text":"A"},"expect":"\\u0041"},{"prompt":"Encode Unicode escapes"},{"prompt":"Show Unicode code escapes"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
