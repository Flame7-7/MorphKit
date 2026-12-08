import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "hexDecode",
  category: "Ciphers & Encodings",
  title: "Hex to text",
  description: "Hex to text using the input text.",
  aliases: ["Decode hexadecimal bytes","Read UTF-8 from hex"],
  keywords: ["hex","text"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Hex to text","input":{"kind":"text","text":"41"},"expect":"A"},{"prompt":"Decode hexadecimal bytes"},{"prompt":"Read UTF-8 from hex"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
