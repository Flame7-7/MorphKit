import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "binaryEncode",
  category: "Ciphers & Encodings",
  title: "Text to binary",
  description: "Text to binary using the input text.",
  aliases: ["Encode UTF-8 as binary","Get binary bytes"],
  keywords: ["text","binary"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Text to binary","input":{"kind":"text","text":"A"},"expect":"01000001"},{"prompt":"Encode UTF-8 as binary"},{"prompt":"Get binary bytes"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
