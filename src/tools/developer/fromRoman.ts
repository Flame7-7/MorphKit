import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "fromRoman",
  category: "Developer",
  title: "Convert Roman to number",
  description: "Read a standard Roman numeral as an integer.",
  aliases: ["Read Roman numerals","Roman numeral to integer"],
  keywords: ["convert","roman","number"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Convert Roman to number","input":{"kind":"text","text":"XLIX"},"expect":"49"},{"prompt":"Read Roman numerals"},{"prompt":"Roman numeral to integer"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
