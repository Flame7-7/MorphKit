import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "parseUrl",
  category: "Developer",
  title: "Parse URL",
  description: "List the scheme, hostname, path, query, and fragment.",
  aliases: ["Break down a URL","Inspect an absolute URL"],
  keywords: ["parse","url"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"Parse URL"},{"prompt":"Break down a URL"},{"prompt":"Inspect an absolute URL"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
