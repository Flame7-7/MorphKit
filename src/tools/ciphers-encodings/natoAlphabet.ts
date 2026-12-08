import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "natoAlphabet",
  category: "Ciphers & Encodings",
  title: "NATO alphabet",
  description: "NATO alphabet using the input text.",
  aliases: ["Spell with NATO words","Make a phonetic spelling"],
  keywords: ["nato","alphabet"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"NATO alphabet","input":{"kind":"text","text":"AB"},"expect":"Alfa Bravo"},{"prompt":"Spell with NATO words"},{"prompt":"Make a phonetic spelling"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
