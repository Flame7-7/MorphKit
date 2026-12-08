import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "unitDataSize",
  category: "Numbers & Calculators",
  title: "Convert data size",
  description: "Convert a value between the supported datasize units.",
  aliases: ["Byte unit converter","DataSize unit conversion"],
  keywords: ["convert","data","size"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"select","label":"From","values":["B","KB","MB","GB","TB","KiB","MiB","GiB"],"default":"B"},"to":{"type":"select","label":"To","values":["B","KB","MB","GB","TB","KiB","MiB","GiB"],"default":"KB"}},
  examples: [{"prompt":"Convert data size","input":{"kind":"text","text":"1000"},"expect":"1 KB"},{"prompt":"Byte unit converter"},{"prompt":"DataSize unit conversion"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
