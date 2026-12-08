import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "morseEncode",
  category: "Ciphers & Encodings",
  title: "Encode Morse code",
  description: "Encode Morse code using the input text.",
  aliases: ["Text to Morse","Make Morse signals"],
  keywords: ["encode","morse","code"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Encode Morse code","input":{"kind":"text","text":"SOS"},"expect":"... --- ..."},{"prompt":"Text to Morse"},{"prompt":"Make Morse signals"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
