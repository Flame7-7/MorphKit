import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcSort",
  category: "Numbers & Calculators",
  title: "Sort numbers",
  description: "Order the numbers from smallest to largest.",
  aliases: ["Order numbers ascending","Sort a list of values"],
  keywords: ["sort","numbers"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Sort numbers","input":{"kind":"text","text":"9 2 4"},"expect":"2, 4, 9"},{"prompt":"Order numbers ascending"},{"prompt":"Sort a list of values"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
