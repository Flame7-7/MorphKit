import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateNanoid",
  category: "Generators",
  title: "Generate Nano ID",
  description: "Generate a URL-safe random string.",
  aliases: ["Make a Nanoid","Create a random URL-safe ID"],
  keywords: ["generate","nano"],
  input: "none",
  output: "text",
  fields: {"length":{"type":"number","label":"Length","min":6,"max":100,"default":21}},
  examples: [{"prompt":"Generate Nano ID"},{"prompt":"Make a Nanoid"},{"prompt":"Create a random URL-safe ID"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
