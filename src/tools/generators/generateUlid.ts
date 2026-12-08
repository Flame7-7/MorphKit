import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateUlid",
  category: "Generators",
  title: "Generate ULID",
  description: "Generate a 26-character sortable identifier.",
  aliases: ["Make a sortable ULID","Create a random ULID"],
  keywords: ["generate","ulid"],
  input: "none",
  output: "text",
  fields: {},
  examples: [{"prompt":"Generate ULID"},{"prompt":"Make a sortable ULID"},{"prompt":"Create a random ULID"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
