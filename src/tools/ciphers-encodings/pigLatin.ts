import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pigLatin",
  category: "Ciphers & Encodings",
  title: "Pig Latin",
  description: "Pig Latin using the input text.",
  aliases: ["Translate to Pig Latin","Convert words to Pig Latin"],
  keywords: ["pig","latin"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Pig Latin","input":{"kind":"text","text":"hello"},"expect":"ellohay"},{"prompt":"Translate to Pig Latin"},{"prompt":"Convert words to Pig Latin"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
