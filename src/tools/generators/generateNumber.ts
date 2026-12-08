import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateNumber",
  category: "Generators",
  title: "Generate random number",
  description: "Generate an integer between inclusive bounds.",
  aliases: ["Pick an integer","Random integer in a range"],
  keywords: ["generate","random","number"],
  input: "none",
  output: "text",
  fields: {"min":{"type":"number","label":"Minimum","min":-1000000000,"max":1000000000,"default":1},"max":{"type":"number","label":"Maximum","min":-1000000000,"max":1000000000,"default":100}},
  examples: [{"prompt":"Generate random number"},{"prompt":"Pick an integer"},{"prompt":"Random integer in a range"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
