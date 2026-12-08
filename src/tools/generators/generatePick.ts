import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generatePick",
  category: "Generators",
  title: "Pick a random line",
  description: "Choose a random value from a supplied list.",
  aliases: ["Choose a random item","Random name picker"],
  keywords: ["pick","random","line"],
  input: "none",
  output: "text",
  fields: {"items":{"type":"text","label":"Names or items","max":3000,"default":"Avery, Jordan, Taylor, Casey, Blake, Charlie"}},
  examples: [{"prompt":"Pick a random line"},{"prompt":"Choose a random item"},{"prompt":"Random name picker"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
