import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "queryToJson",
  category: "Developer",
  title: "Query string to JSON",
  description: "Read a query string and preserve repeated keys as arrays.",
  aliases: ["Parse query parameters","Decode URL query into JSON"],
  keywords: ["query","string","json"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Query string to JSON","input":{"kind":"text","text":"a=1&a=2"},"expect":"{\n  \"a\": [\n    \"1\",\n    \"2\"\n  ]\n}"},{"prompt":"Parse query parameters"},{"prompt":"Decode URL query into JSON"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
