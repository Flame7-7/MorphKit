import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "caesar",
  category: "Ciphers & Encodings",
  title: "Caesar cipher",
  description: "Caesar cipher using the input text.",
  aliases: ["Shift alphabet letters","Caesar shift"],
  keywords: ["caesar","cipher"],
  input: "text",
  output: "text",
  fields: {"shift":{"type":"number","label":"Shift","min":-25,"max":25,"default":3}},
  examples: [{"prompt":"Caesar cipher","input":{"kind":"text","text":"Zebra"},"expect":"Cheud"},{"prompt":"Shift alphabet letters"},{"prompt":"Caesar shift"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/ciphers")).run(step, data);
