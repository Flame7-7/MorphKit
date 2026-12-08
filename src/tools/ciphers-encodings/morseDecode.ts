import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "morseDecode",
  category: "Ciphers & Encodings",
  title: "Decode Morse code",
  description: "Decode Morse code using the input text.",
  aliases: ["Morse to text","Read Morse signals"],
  keywords: ["decode","morse","code"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Decode Morse code","input":{"kind":"text","text":"... --- ..."},"expect":"SOS"},{"prompt":"Morse to text"},{"prompt":"Read Morse signals"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
