import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jsonSortKeys",
  category: "Developer",
  title: "Sort JSON keys",
  description: "Recursively sort keys of JSON objects.",
  aliases: ["Alphabetize JSON object keys","Order keys in JSON"],
  keywords: ["sort","json","keys"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Sort JSON keys","input":{"kind":"text","text":"{\"b\":2,\"a\":1}"},"expect":"{\n  \"a\": 1,\n  \"b\": 2\n}"},{"prompt":"Alphabetize JSON object keys"},{"prompt":"Order keys in JSON"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
