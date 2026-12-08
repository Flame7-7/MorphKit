import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "atbash",
  category: "Ciphers & Encodings",
  title: "Atbash cipher",
  description: "Atbash cipher using the input text.",
  aliases: ["Reverse the alphabet cipher","Encode with Atbash"],
  keywords: ["atbash","cipher"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Atbash cipher","input":{"kind":"text","text":"Abc"},"expect":"Zyx"},{"prompt":"Reverse the alphabet cipher"},{"prompt":"Encode with Atbash"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
