import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jsonToQuery",
  category: "Developer",
  title: "JSON to query string",
  description: "Encode a flat JSON object as URL query parameters.",
  aliases: ["Encode URL parameters","Make query parameters from JSON"],
  keywords: ["json","query","string"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"JSON to query string","input":{"kind":"text","text":"{\"a\":1}"},"expect":"a=1"},{"prompt":"Encode URL parameters"},{"prompt":"Make query parameters from JSON"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
