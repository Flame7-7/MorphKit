import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "htmlFormat",
  category: "Developer",
  title: "Format HTML",
  description: "Format HTML source as readable text.",
  aliases: ["Beautify HTML","Indent HTML source"],
  keywords: ["format","html"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Format HTML"},{"prompt":"Beautify HTML"},{"prompt":"Indent HTML source"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
