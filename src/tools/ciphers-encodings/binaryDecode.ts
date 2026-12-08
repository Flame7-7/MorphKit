import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "binaryDecode",
  category: "Ciphers & Encodings",
  title: "Binary to text",
  description: "Binary to text using the input text.",
  aliases: ["Decode binary bytes","Read bits as text"],
  keywords: ["binary","text"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Binary to text","input":{"kind":"text","text":"01000001"},"expect":"A"},{"prompt":"Decode binary bytes"},{"prompt":"Read bits as text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
