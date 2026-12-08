import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateSecretSanta",
  category: "Generators",
  title: "Secret Santa draw",
  description: "Draw cyclic gift assignments with no self-pairings.",
  aliases: ["Random gift assignments","Pair names for Secret Santa"],
  keywords: ["secret","santa","draw"],
  input: "none",
  output: "text",
  fields: {"items":{"type":"text","label":"Names or items","max":3000,"default":"Avery, Jordan, Taylor, Casey, Blake, Charlie"}},
  examples: [{"prompt":"Secret Santa draw"},{"prompt":"Random gift assignments"},{"prompt":"Pair names for Secret Santa"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
