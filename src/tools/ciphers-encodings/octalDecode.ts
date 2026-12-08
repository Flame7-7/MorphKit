import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "octalDecode",
  category: "Ciphers & Encodings",
  title: "Octal to text",
  description: "Octal to text using the input text.",
  aliases: ["Decode octal bytes","Read octal codes"],
  keywords: ["octal","text"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Octal to text","input":{"kind":"text","text":"101"},"expect":"A"},{"prompt":"Decode octal bytes"},{"prompt":"Read octal codes"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
