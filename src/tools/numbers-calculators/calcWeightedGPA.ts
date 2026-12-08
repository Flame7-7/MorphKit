import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcWeightedGPA",
  category: "Numbers & Calculators",
  title: "Weighted GPA",
  description: "Enter alternating grade points and credit values.",
  aliases: ["Calculate SGPA","Credit-weighted grade average"],
  keywords: ["weighted","gpa"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Weighted GPA","input":{"kind":"text","text":"8 3 10 1"},"expect":"8.5"},{"prompt":"Calculate SGPA"},{"prompt":"Credit-weighted grade average"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
