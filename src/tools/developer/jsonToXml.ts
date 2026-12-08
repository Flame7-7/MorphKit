import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jsonToXml",
  category: "Developer",
  title: "JSON to XML",
  description: "Build XML from a JSON object with one root element.",
  aliases: ["Write JSON as XML","Convert JSON to XML markup"],
  keywords: ["json","xml"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"JSON to XML","input":{"kind":"text","text":"{\"a\":\"x\"}"},"expect":"<a>x</a>"},{"prompt":"Write JSON as XML"},{"prompt":"Convert JSON to XML markup"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
