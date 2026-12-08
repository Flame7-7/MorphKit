import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateLorem",
  category: "Generators",
  title: "Generate lorem ipsum paragraphs",
  description: "Generate a chosen number of lorem ipsum paragraphs.",
  aliases: ["Placeholder text paragraphs","Create sample filler text"],
  keywords: ["generate","lorem","ipsum","paragraphs"],
  input: "none",
  output: "text",
  fields: {"count":{"type":"number","label":"Paragraphs","min":1,"max":80,"default":3}},
  examples: [{"prompt":"Generate lorem ipsum paragraphs"},{"prompt":"Placeholder text paragraphs"},{"prompt":"Create sample filler text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
