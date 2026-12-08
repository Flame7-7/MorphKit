import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "generateCalendar",
  category: "Generators",
  title: "Generate ICS event",
  description: "Create an all-day event as an ICS download.",
  aliases: ["Create a calendar event file","Make an iCalendar file"],
  keywords: ["generate","ics","event"],
  input: "none",
  output: "files",
  fields: {"title":{"type":"text","label":"Event title","max":180,"default":"Project kickoff"},"start":{"type":"text","label":"Start date","max":10,"default":"2026-12-08"},"days":{"type":"number","label":"Days","min":1,"max":365,"default":1}},
  examples: [{"prompt":"Generate ICS event"},{"prompt":"Create a calendar event file"},{"prompt":"Make an iCalendar file"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/generators")).run(step, data);
