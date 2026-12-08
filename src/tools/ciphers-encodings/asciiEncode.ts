import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "asciiEncode",
  category: "Ciphers & Encodings",
  title: "ASCII character codes",
  description: "ASCII character codes using the input text.",
  aliases: ["Text to ASCII codes","Encode decimal ASCII"],
  keywords: ["ascii","character","codes"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"ASCII character codes","input":{"kind":"text","text":"A"},"expect":"65"},{"prompt":"Text to ASCII codes"},{"prompt":"Encode decimal ASCII"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
