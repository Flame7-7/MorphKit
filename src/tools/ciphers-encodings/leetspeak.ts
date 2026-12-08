import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "leetspeak",
  category: "Ciphers & Encodings",
  title: "Leetspeak",
  description: "Leetspeak using the input text.",
  aliases: ["Convert text to 1337","Make l33t text"],
  keywords: ["leetspeak"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Leetspeak","input":{"kind":"text","text":"leet"},"expect":"l337"},{"prompt":"Convert text to 1337"},{"prompt":"Make l33t text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
