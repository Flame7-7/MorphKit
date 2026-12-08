import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "hexEncode",
  category: "Ciphers & Encodings",
  title: "Text to hex",
  description: "Text to hex using the input text.",
  aliases: ["Encode UTF-8 as hex","Show hexadecimal bytes"],
  keywords: ["text","hex"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Text to hex","input":{"kind":"text","text":"A"},"expect":"41"},{"prompt":"Encode UTF-8 as hex"},{"prompt":"Show hexadecimal bytes"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
