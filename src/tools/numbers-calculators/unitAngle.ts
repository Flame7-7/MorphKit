import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unitAngle",
  category: "Numbers & Calculators",
  title: "Convert angles",
  description: "Convert a value between the supported angle units.",
  aliases: ["Angle units","Angle unit conversion"],
  keywords: ["convert","angles"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["deg","rad","grad","turn"],"default":"deg"},"to":{"type":"select","label":"To","values":["deg","rad","grad","turn"],"default":"rad"}},
  examples: [{"prompt":"Convert angles","input":{"kind":"text","text":"180"},"expect":"3.14159265359 rad"},{"prompt":"Angle units"},{"prompt":"Angle unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
