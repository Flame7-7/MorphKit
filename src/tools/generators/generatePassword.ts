import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generatePassword",
  category: "Generators",
  title: "Generate password",
  description: "Generate a random password with uppercase, lowercase, digits, and symbols.",
  aliases: ["Make a random password","Create a strong password"],
  keywords: ["generate","password"],
  input: "none",
  output: "text",
  fields: {"length":{"type":"number","label":"Length","min":8,"max":128,"default":20}},
  examples: [{"prompt":"Generate password"},{"prompt":"Make a random password"},{"prompt":"Create a strong password"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
