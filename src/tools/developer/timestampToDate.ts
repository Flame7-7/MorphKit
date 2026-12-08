import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "timestampToDate",
  category: "Developer",
  title: "Unix timestamp to date",
  description: "Convert seconds or milliseconds since the Unix epoch to an ISO date-time.",
  aliases: ["Convert epoch to ISO date","Read Unix time as UTC"],
  keywords: ["unix","timestamp","date"],
  input: "text",
  output: "text",
  fields: {"unit":{"type":"select","label":"Epoch unit","values":["seconds","milliseconds"],"default":"seconds"}},
  examples: [{"prompt":"Unix timestamp to date","input":{"kind":"text","text":"0"},"expect":"1970-01-01T00:00:00.000Z"},{"prompt":"Convert epoch to ISO date"},{"prompt":"Read Unix time as UTC"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
