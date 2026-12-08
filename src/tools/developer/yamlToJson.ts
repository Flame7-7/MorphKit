import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "yamlToJson",
  category: "Developer",
  title: "YAML to JSON",
  description: "Parse YAML and format it as JSON.",
  aliases: ["Convert YAML into JSON","Read YAML as JSON"],
  keywords: ["yaml","json"],
  input: "text",
  output: "text",
  fields: {},
  examples: [{"prompt":"YAML to JSON","input":{"kind":"text","text":"a: 1"},"expect":"{\n  \"a\": 1\n}"},{"prompt":"Convert YAML into JSON"},{"prompt":"Read YAML as JSON"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/developer-extras")).run(step, data);
