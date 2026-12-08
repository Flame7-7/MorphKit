import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcCelsius",
  category: "Numbers & Calculators",
  title: "Convert temperature",
  description: "Convert temperatures above absolute zero.",
  aliases: ["Temperature units","Celsius Fahrenheit Kelvin converter"],
  keywords: ["convert","temperature"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["°C","°F","K"],"default":"°C"},"to":{"type":"select","label":"To","values":["°C","°F","K"],"default":"°F"}},
  examples: [{"prompt":"Convert temperature","input":{"kind":"text","text":"100"},"expect":"212 °F"},{"prompt":"Temperature units"},{"prompt":"Celsius Fahrenheit Kelvin converter"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
