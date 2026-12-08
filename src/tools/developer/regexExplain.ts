import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "regexExplain",
  category: "Developer",
  title: "Explain a regex",
  description: "Label common tokens in a regular expression.",
  aliases: ["Explain regular-expression tokens","Read regex syntax"],
  keywords: ["explain","regex"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Explain a regex"},{"prompt":"Explain regular-expression tokens"},{"prompt":"Read regex syntax"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
