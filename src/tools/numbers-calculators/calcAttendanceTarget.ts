import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcAttendanceTarget",
  category: "Numbers & Calculators",
  title: "Attendance target",
  description: "Enter attended classes, total classes, and target percent.",
  aliases: ["Classes to attend for target","How many classes can I miss"],
  keywords: ["attendance","target"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Attendance target","input":{"kind":"text","text":"18 25 75"},"expect":"Attend 3 more classes"},{"prompt":"Classes to attend for target"},{"prompt":"How many classes can I miss"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
