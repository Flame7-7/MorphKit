import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "calcAttendance",
  category: "Numbers & Calculators",
  title: "Attendance percentage",
  description: "Enter attended classes followed by total classes.",
  aliases: ["Calculate class attendance","Classes attended as a percent"],
  keywords: ["attendance","percentage"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Attendance percentage","input":{"kind":"text","text":"24 30"},"expect":"80%"},{"prompt":"Calculate class attendance"},{"prompt":"Classes attended as a percent"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
