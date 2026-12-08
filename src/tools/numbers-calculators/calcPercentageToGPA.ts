import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcPercentageToGPA",
  category: "Numbers & Calculators",
  title: "Percentage to CGPA",
  description: "Enter the percentage. Set the factor for your grading system.",
  aliases: ["Convert percent to grade point","CGPA from percentage"],
  keywords: ["percentage","cgpa"],
  input: "text",
  output: "text",
  fields: {"factor":{"type":"select","label":"Conversion factor","values":["9.5","10","9","8"],"default":"9.5"}},
  examples: [{"prompt":"Percentage to CGPA","input":{"kind":"text","text":"76"},"expect":"8"},{"prompt":"Convert percent to grade point"},{"prompt":"CGPA from percentage"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
