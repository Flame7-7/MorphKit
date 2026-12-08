import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unitArea",
  category: "Numbers & Calculators",
  title: "Convert area",
  description: "Convert a value between the supported area units.",
  aliases: ["Surface area units","Area unit conversion"],
  keywords: ["convert","area"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["cm²","m²","km²","ft²","acre","ha"],"default":"cm²"},"to":{"type":"select","label":"To","values":["cm²","m²","km²","ft²","acre","ha"],"default":"m²"}},
  examples: [{"prompt":"Convert area","input":{"kind":"text","text":"10000"},"expect":"1 m²"},{"prompt":"Surface area units"},{"prompt":"Area unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
