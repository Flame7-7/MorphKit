import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "dateToTimestamp",
  category: "Developer",
  title: "Date to Unix timestamp",
  description: "Convert an ISO date-time with an offset to epoch seconds or milliseconds.",
  aliases: ["Convert ISO date to epoch","Get Unix time from date"],
  keywords: ["date","unix","timestamp"],
  input: "text",
  output: "text",
  fields: {"unit":{"type":"select","label":"Epoch unit","values":["seconds","milliseconds"],"default":"seconds"}},
  examples: [{"prompt":"Date to Unix timestamp","input":{"kind":"text","text":"1970-01-01T00:00:00Z"},"expect":"0"},{"prompt":"Convert ISO date to epoch"},{"prompt":"Get Unix time from date"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
