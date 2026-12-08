import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unitCooking",
  category: "Numbers & Calculators",
  title: "Convert cooking measures",
  description: "Convert a value between the supported cooking units.",
  aliases: ["Recipe unit converter","Cooking unit conversion"],
  keywords: ["convert","cooking","measures"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["ml","tsp (US)","tbsp (US)","cup (US)","cup (metric)","l"],"default":"ml"},"to":{"type":"select","label":"To","values":["ml","tsp (US)","tbsp (US)","cup (US)","cup (metric)","l"],"default":"tsp (US)"}},
  examples: [{"prompt":"Convert cooking measures","input":{"kind":"text","text":"4.92892159375"},"expect":"1 tsp (US)"},{"prompt":"Recipe unit converter"},{"prompt":"Cooking unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
