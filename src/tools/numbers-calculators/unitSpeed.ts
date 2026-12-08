import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unitSpeed",
  category: "Numbers & Calculators",
  title: "Convert speed units",
  description: "Convert a value between the supported speed units.",
  aliases: ["Velocity converter","Speed unit conversion"],
  keywords: ["convert","speed","units"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["m/s","km/h","mph","knot"],"default":"m/s"},"to":{"type":"select","label":"To","values":["m/s","km/h","mph","knot"],"default":"km/h"}},
  examples: [{"prompt":"Convert speed units","input":{"kind":"text","text":"10"},"expect":"36 km/h"},{"prompt":"Velocity converter"},{"prompt":"Speed unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
