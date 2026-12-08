import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateDice",
  category: "Generators",
  title: "Roll dice",
  description: "Roll a configurable number of dice.",
  aliases: ["Simulate a die roll","Throw dice"],
  keywords: ["roll","dice"],
  input: "none",
  output: "text",
  fields: {"count":{"type":"number","label":"Dice","min":1,"max":100,"default":2},"sides":{"type":"number","label":"Sides","min":2,"max":1000,"default":6}},
  examples: [{"prompt":"Roll dice"},{"prompt":"Simulate a die roll"},{"prompt":"Throw dice"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
