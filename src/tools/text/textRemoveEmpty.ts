import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textRemoveEmpty","category":"Text","title":"Remove empty lines","description":"Drop lines containing only whitespace.","icon":"ListFilter",
  aliases: ["Remove blank lines","Drop empty rows"], keywords: ["remove","empty","lines"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:remove|drop|delete|strip|skip)\b.*\b(?:empty|blank|whitespace-only)\s+(?:lines|rows)\b/i],
  examples: [{"prompt":"Remove empty lines"},{"prompt":"Remove blank lines"},{"prompt":"Drop empty rows"}],
});
