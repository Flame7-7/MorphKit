import { defineTool } from "../types";
export { zip as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"zipFiles","category":"Files","title":"Create ZIP","description":"Bundle files or the output of a workflow.","icon":"Archive",
  aliases: ["Create a ZIP","Archive these files"], keywords: ["create"],
  input: "files", output: "files", fields: {},
  patterns: [/\b(?:zip|archive)\b/i],
  exclude: /\b(?:unzip|extract|open|inspect)\b/i,
  examples: [{"prompt":"Create ZIP"},{"prompt":"Create a ZIP"},{"prompt":"Archive these files"}],
});
