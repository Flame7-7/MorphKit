import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unitPower",
  category: "Numbers & Calculators",
  title: "Convert power",
  description: "Convert a value between the supported power units.",
  aliases: ["Power units","Power unit conversion"],
  keywords: ["convert","power"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["W","kW","MW","hp"],"default":"W"},"to":{"type":"select","label":"To","values":["W","kW","MW","hp"],"default":"kW"}},
  examples: [{"prompt":"Convert power","input":{"kind":"text","text":"1000"},"expect":"1 kW"},{"prompt":"Power units"},{"prompt":"Power unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
