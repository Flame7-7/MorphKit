import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unitTime",
  category: "Numbers & Calculators",
  title: "Convert time units",
  description: "Convert a value between the supported time units.",
  aliases: ["Duration converter","Time unit conversion"],
  keywords: ["convert","time","units"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["ms","s","min","h","day","week"],"default":"ms"},"to":{"type":"select","label":"To","values":["ms","s","min","h","day","week"],"default":"s"}},
  examples: [{"prompt":"Convert time units","input":{"kind":"text","text":"1000"},"expect":"1 s"},{"prompt":"Duration converter"},{"prompt":"Time unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
