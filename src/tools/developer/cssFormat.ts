import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "cssFormat",
  category: "Developer",
  title: "Format CSS",
  description: "Format CSS using a stylesheet parser.",
  aliases: ["Beautify CSS","Indent a stylesheet"],
  keywords: ["format","css"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Format CSS"},{"prompt":"Beautify CSS"},{"prompt":"Indent a stylesheet"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
