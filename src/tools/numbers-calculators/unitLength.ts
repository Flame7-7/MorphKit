import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unitLength",
  category: "Numbers & Calculators",
  title: "Convert length",
  description: "Convert a value between the supported length units.",
  aliases: ["Distance units","Length unit conversion"],
  keywords: ["convert","length"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["mm","cm","m","km","in","ft","yd","mi"],"default":"mm"},"to":{"type":"select","label":"To","values":["mm","cm","m","km","in","ft","yd","mi"],"default":"cm"}},
  examples: [{"prompt":"Convert length","input":{"kind":"text","text":"1000"},"expect":"100 cm"},{"prompt":"Distance units"},{"prompt":"Length unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
