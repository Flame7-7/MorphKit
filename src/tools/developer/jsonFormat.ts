import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"jsonFormat","category":"Developer","title":"Format JSON","description":"Validate and indent JSON for readability.","icon":"Braces",
  aliases: ["Pretty print JSON","Format JSON with 4 spaces"], keywords: ["format","json"],
  input: "text", output: "text", fields: {"indent":{"type":"number","label":"Spaces per indent","min":1,"max":8,"default":2}},
  patterns: [/\b(?:format|pretty[ -]?print|indent|beautify)\b.*\bjson\b|^json$/i],
  parseOptions: parseOptions.jsonFormat,
  examples: [{"prompt":"Format JSON"},{"prompt":"Pretty print JSON"},{"prompt":"Format JSON with 4 spaces"}],
});
