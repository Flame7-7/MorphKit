import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "cronExplain",
  category: "Developer",
  title: "Explain cron expression",
  description: "Describe the five fields in a numeric cron schedule.",
  aliases: ["Read a cron schedule","Decode five cron fields"],
  keywords: ["explain","cron","expression"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Explain cron expression"},{"prompt":"Read a cron schedule"},{"prompt":"Decode five cron fields"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
