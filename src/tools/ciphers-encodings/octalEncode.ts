import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "octalEncode",
  category: "Ciphers & Encodings",
  title: "Text to octal",
  description: "Text to octal using the input text.",
  aliases: ["Write text as octal bytes","Encode octal codes"],
  keywords: ["text","octal"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Text to octal","input":{"kind":"text","text":"A"},"expect":"101"},{"prompt":"Write text as octal bytes"},{"prompt":"Encode octal codes"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
