import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "xmlFormat",
  category: "Developer",
  title: "Format XML",
  description: "Validate and indent XML while keeping element order.",
  aliases: ["Pretty print XML","Indent XML markup"],
  keywords: ["format","xml"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Format XML"},{"prompt":"Pretty print XML"},{"prompt":"Indent XML markup"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
