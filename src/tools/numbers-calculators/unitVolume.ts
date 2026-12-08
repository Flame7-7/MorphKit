import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unitVolume",
  category: "Numbers & Calculators",
  title: "Convert volume",
  description: "Convert a value between the supported volume units.",
  aliases: ["Liquid volume units","Volume unit conversion"],
  keywords: ["convert","volume"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["ml","l","m³","fl oz (US)","gal (US)"],"default":"ml"},"to":{"type":"select","label":"To","values":["ml","l","m³","fl oz (US)","gal (US)"],"default":"l"}},
  examples: [{"prompt":"Convert volume","input":{"kind":"text","text":"1000"},"expect":"1 l"},{"prompt":"Liquid volume units"},{"prompt":"Volume unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
