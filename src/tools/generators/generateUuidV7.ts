import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateUuidV7",
  category: "Generators",
  title: "Generate UUID v7",
  description: "Generate a timestamp-ordered UUID with random trailing bits.",
  aliases: ["Timestamp UUID","Make a version 7 UUID"],
  keywords: ["generate","uuid"],
  input: "none",
  output: "text",
  fields: {},
  examples: [{"prompt":"Generate UUID v7"},{"prompt":"Timestamp UUID"},{"prompt":"Make a version 7 UUID"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
