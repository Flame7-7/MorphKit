import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateFakeUsers",
  category: "Generators",
  title: "Generate fake JSON users",
  description: "Create fictional JSON user records on the reserved .test domain.",
  aliases: ["Create dummy user records","Make synthetic user data"],
  keywords: ["generate","fake","json","users"],
  input: "none",
  output: "text",
  fields: {"count":{"type":"number","label":"Users","min":1,"max":100,"default":5}},
  examples: [{"prompt":"Generate fake JSON users"},{"prompt":"Create dummy user records"},{"prompt":"Make synthetic user data"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
