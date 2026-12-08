import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "rot13",
  category: "Ciphers & Encodings",
  title: "ROT13 text",
  description: "ROT13 text using the input text.",
  aliases: ["Apply rot 13","Rotate letters by 13"],
  keywords: ["rot13","text"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"ROT13 text","input":{"kind":"text","text":"Hello"},"expect":"Uryyb"},{"prompt":"Apply rot 13"},{"prompt":"Rotate letters by 13"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
