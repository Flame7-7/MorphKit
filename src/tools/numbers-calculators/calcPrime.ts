import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcPrime",
  category: "Numbers & Calculators",
  title: "Check prime number",
  description: "Test an integer for primality.",
  aliases: ["Prime checker","Is this number prime"],
  keywords: ["check","prime","number"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Check prime number","input":{"kind":"text","text":"97"},"expect":"Prime"},{"prompt":"Prime checker"},{"prompt":"Is this number prime"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
