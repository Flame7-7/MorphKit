import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "toRoman",
  category: "Developer",
  title: "Convert number to Roman",
  description: "Convert an integer from 1 to 3,999 to a Roman numeral.",
  aliases: ["Arabic to Roman numeral","Write an integer as Roman numerals"],
  keywords: ["convert","number","roman"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Convert number to Roman","input":{"kind":"text","text":"49"},"expect":"XLIX"},{"prompt":"Arabic to Roman numeral"},{"prompt":"Write an integer as Roman numerals"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
