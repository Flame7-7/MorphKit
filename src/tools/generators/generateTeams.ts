import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateTeams",
  category: "Generators",
  title: "Generate random teams",
  description: "Shuffle a list of names and distribute them across teams.",
  aliases: ["Split into teams","Randomize groups of people"],
  keywords: ["generate","random","teams"],
  input: "none",
  output: "text",
  fields: {"items":{"type":"text","label":"Names or items","max":3000,"default":"Avery, Jordan, Taylor, Casey, Blake, Charlie"},"count":{"type":"number","label":"Teams","min":2,"max":24,"default":2}},
  examples: [{"prompt":"Generate random teams"},{"prompt":"Split into teams"},{"prompt":"Randomize groups of people"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
