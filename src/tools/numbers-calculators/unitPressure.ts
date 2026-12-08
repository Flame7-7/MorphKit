import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unitPressure",
  category: "Numbers & Calculators",
  title: "Convert pressure",
  description: "Convert a value between the supported pressure units.",
  aliases: ["Pressure units","Pressure unit conversion"],
  keywords: ["convert","pressure"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["Pa","kPa","bar","atm","psi","torr"],"default":"Pa"},"to":{"type":"select","label":"To","values":["Pa","kPa","bar","atm","psi","torr"],"default":"kPa"}},
  examples: [{"prompt":"Convert pressure","input":{"kind":"text","text":"1000"},"expect":"1 kPa"},{"prompt":"Pressure units"},{"prompt":"Pressure unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
