import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcCGPA",
  category: "Numbers & Calculators",
  title: "CGPA to percentage",
  description: "Enter the CGPA. Set the factor for your grading system.",
  aliases: ["Convert grade point to percent","Percentage from CGPA"],
  keywords: ["cgpa","percentage"],
  input: "text",
  output: "text",
  fields: {"factor":{"type":"select","label":"Conversion factor","values":["9.5","10","9","8"],"default":"9.5"}},
  examples: [{"prompt":"CGPA to percentage","input":{"kind":"text","text":"8"},"expect":"76%"},{"prompt":"Convert grade point to percent"},{"prompt":"Percentage from CGPA"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
