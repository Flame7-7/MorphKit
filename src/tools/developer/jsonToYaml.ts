import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jsonToYaml",
  category: "Developer",
  title: "JSON to YAML",
  description: "Convert JSON data to YAML.",
  aliases: ["Convert JSON into YAML","Write JSON as YAML"],
  keywords: ["json","yaml"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"JSON to YAML","input":{"kind":"text","text":"{\"a\":1}"},"expect":"a: 1\n"},{"prompt":"Convert JSON into YAML"},{"prompt":"Write JSON as YAML"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
