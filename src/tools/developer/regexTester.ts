import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "regexTester",
  category: "Developer",
  title: "Regex tester",
  description: "Find the first 200 matches of a simple JavaScript regular expression.",
  aliases: ["Test a regular expression","Find regular-expression matches"],
  keywords: ["regex","tester"],
  input: "text",
  output: "text",
  fields: {"pattern":{"type":"text","label":"Pattern","max":160,"default":"\\d+"},"caseSensitive":{"type":"select","label":"Case-sensitive","values":["yes","no"],"default":"yes"}},
  examples: [{"prompt":"Regex tester","input":{"kind":"text","text":"abc 123"},"expect":"4: 123"},{"prompt":"Test a regular expression"},{"prompt":"Find regular-expression matches"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
