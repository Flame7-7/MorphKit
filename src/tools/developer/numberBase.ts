import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "numberBase",
  category: "Developer",
  title: "Convert number base",
  description: "Convert an integer between bases 2 through 36 exactly.",
  aliases: ["Change integer radix","Convert decimal to hexadecimal"],
  keywords: ["convert","number","base"],
  input: "text",
  output: "text",
  fields: {"from":{"type":"number","label":"Input base","min":2,"max":36,"default":10},"to":{"type":"number","label":"Output base","min":2,"max":36,"default":16}},
  examples: [{"prompt":"Convert number base","input":{"kind":"text","text":"255"},"expect":"ff"},{"prompt":"Change integer radix"},{"prompt":"Convert decimal to hexadecimal"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
