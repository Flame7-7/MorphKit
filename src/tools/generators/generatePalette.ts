import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generatePalette",
  category: "Generators",
  title: "Generate random color palette",
  description: "Generate a list of random HEX colors.",
  aliases: ["Make random HEX swatches","Generate color swatches"],
  keywords: ["generate","random","color","palette"],
  input: "none",
  output: "text",
  fields: {"count":{"type":"number","label":"Colors","min":1,"max":24,"default":6}},
  examples: [{"prompt":"Generate random color palette"},{"prompt":"Make random HEX swatches"},{"prompt":"Generate color swatches"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
