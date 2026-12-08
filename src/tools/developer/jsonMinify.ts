import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"jsonMinify","category":"Developer","title":"Minify JSON","description":"Validate JSON and remove extra whitespace.","icon":"Braces",
  aliases: ["Compact JSON","Remove whitespace from JSON"], keywords: ["minify","json"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:minify|compact)\b.*\bjson\b|\bjson\b.*\b(?:minify|compact)\b/i],
  examples: [{"prompt":"Minify JSON"},{"prompt":"Compact JSON"},{"prompt":"Remove whitespace from JSON"}],
});
