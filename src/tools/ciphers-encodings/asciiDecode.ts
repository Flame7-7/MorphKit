import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "asciiDecode",
  category: "Ciphers & Encodings",
  title: "Decode ASCII codes",
  description: "Decode ASCII codes using the input text.",
  aliases: ["ASCII numbers to text","Read decimal ASCII"],
  keywords: ["decode","ascii","codes"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Decode ASCII codes","input":{"kind":"text","text":"65"},"expect":"A"},{"prompt":"ASCII numbers to text"},{"prompt":"Read decimal ASCII"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
