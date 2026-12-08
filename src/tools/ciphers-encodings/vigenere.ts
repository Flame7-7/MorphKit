import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "vigenere",
  category: "Ciphers & Encodings",
  title: "Vigenère cipher",
  description: "Vigenère cipher using the input text.",
  aliases: ["Encode Vigenere","Cipher text with a keyword"],
  keywords: ["vigen","cipher"],
  input: "text",
  output: "text",
  fields: {"key":{"type":"text","label":"Keyword","max":80,"default":"KEY"},"mode":{"type":"select","label":"Action","values":["encode","decode"],"default":"encode"}},
  examples: [{"prompt":"Vigenère cipher","input":{"kind":"text","text":"HELLO"},"expect":"RIJVS"},{"prompt":"Encode Vigenere"},{"prompt":"Cipher text with a keyword"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
