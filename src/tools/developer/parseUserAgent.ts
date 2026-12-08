import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "parseUserAgent",
  category: "Developer",
  title: "Parse user agent",
  description: "Display browser and platform tokens found in a user-agent string.",
  aliases: ["Read user agent tokens","Identify browser and platform tokens"],
  keywords: ["parse","user","agent"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Parse user agent"},{"prompt":"Read user agent tokens"},{"prompt":"Identify browser and platform tokens"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
