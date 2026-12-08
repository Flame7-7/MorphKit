import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jsFormat",
  category: "Developer",
  title: "Format JavaScript",
  description: "Format JavaScript source without running it.",
  aliases: ["Beautify JavaScript","Indent JavaScript code"],
  keywords: ["format","javascript"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Format JavaScript"},{"prompt":"Beautify JavaScript"},{"prompt":"Indent JavaScript code"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
