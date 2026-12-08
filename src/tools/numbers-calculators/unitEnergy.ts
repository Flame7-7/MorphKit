import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unitEnergy",
  category: "Numbers & Calculators",
  title: "Convert energy",
  description: "Convert a value between the supported energy units.",
  aliases: ["Energy units","Energy unit conversion"],
  keywords: ["convert","energy"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["J","kJ","cal","kcal","kWh","eV"],"default":"J"},"to":{"type":"select","label":"To","values":["J","kJ","cal","kcal","kWh","eV"],"default":"kJ"}},
  examples: [{"prompt":"Convert energy","input":{"kind":"text","text":"1000"},"expect":"1 kJ"},{"prompt":"Energy units"},{"prompt":"Energy unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
