import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generatePassphrase",
  category: "Generators",
  title: "Generate passphrase",
  description: "Generate a random phrase using a 75-word local list. Use a longer phrase for stronger protection.",
  aliases: ["Make a random word phrase","Create a memorable passphrase"],
  keywords: ["generate","passphrase"],
  input: "none",
  output: "text",
  fields: {"words":{"type":"number","label":"Words","min":6,"max":30,"default":10}},
  examples: [{"prompt":"Generate passphrase"},{"prompt":"Make a random word phrase"},{"prompt":"Create a memorable passphrase"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
