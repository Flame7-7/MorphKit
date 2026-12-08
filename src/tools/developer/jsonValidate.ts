import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "jsonValidate",
  category: "Developer",
  title: "Validate JSON",
  description: "Check that JSON is syntactically valid.",
  aliases: ["Check JSON syntax","Is this valid JSON"],
  keywords: ["validate","json"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Validate JSON","input":{"kind":"text","text":"{}"},"expect":"Valid JSON"},{"prompt":"Check JSON syntax"},{"prompt":"Is this valid JSON"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
