import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateUuid",
  category: "Generators",
  title: "Generate UUID v4",
  description: "Generate random RFC UUIDs in the browser.",
  aliases: ["Random UUID","Make a version 4 UUID"],
  keywords: ["generate","uuid"],
  input: "none",
  output: "text",
  fields: {"count":{"type":"number","label":"UUIDs","min":1,"max":100,"default":1}},
  examples: [{"prompt":"Generate UUID v4"},{"prompt":"Random UUID"},{"prompt":"Make a version 4 UUID"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
