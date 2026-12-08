import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unitMass",
  category: "Numbers & Calculators",
  title: "Convert mass",
  description: "Convert a value between the supported mass units.",
  aliases: ["Weight units","Mass unit conversion"],
  keywords: ["convert","mass"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["mg","g","kg","oz","lb","tonne"],"default":"mg"},"to":{"type":"select","label":"To","values":["mg","g","kg","oz","lb","tonne"],"default":"g"}},
  examples: [{"prompt":"Convert mass","input":{"kind":"text","text":"1000"},"expect":"1 g"},{"prompt":"Weight units"},{"prompt":"Mass unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
