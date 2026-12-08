import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "xmlToJson",
  category: "Developer",
  title: "XML to JSON",
  description: "Convert XML elements and attributes to JSON.",
  aliases: ["Parse XML as JSON","Convert XML into JSON"],
  keywords: ["xml","json"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"XML to JSON","input":{"kind":"text","text":"<a>x</a>"},"expect":"{\n  \"a\": \"x\"\n}"},{"prompt":"Parse XML as JSON"},{"prompt":"Convert XML into JSON"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
