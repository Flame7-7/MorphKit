import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcMultiply",
  category: "Numbers & Calculators",
  title: "Multiply numbers",
  description: "Multiply all the input numbers.",
  aliases: ["Product of a list","Calculate a numeric product"],
  keywords: ["multiply","numbers"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Multiply numbers","input":{"kind":"text","text":"2 4 9"},"expect":"72"},{"prompt":"Product of a list"},{"prompt":"Calculate a numeric product"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
