import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "dateTimeZone",
  category: "Numbers & Calculators",
  title: "Convert time zone",
  description: "Enter an ISO timestamp with its UTC offset, then choose an IANA zone.",
  aliases: ["Show an instant in another zone","Time zone converter"],
  keywords: ["convert","time","zone"],
  input: "text",
  output: "text",
  fields: {"zone":{"type":"text","label":"Time zone","max":80,"default":"UTC"}},
  examples: [{"prompt":"Convert time zone","input":{"kind":"text","text":"2024-01-02T12:00Z"},"expect":"2 Jan 2024, 12:00"},{"prompt":"Show an instant in another zone"},{"prompt":"Time zone converter"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/calculators")).run(step, data);
