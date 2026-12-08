import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textUppercase","category":"Text","title":"Uppercase text","description":"Convert all letters to uppercase.","icon":"CaseUpper",
  aliases: ["Make this all caps","Convert to capital letters"], keywords: ["uppercase","text"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:upper\s*case|capital letters|all caps)\b/i],
  examples: [{"prompt":"Uppercase text"},{"prompt":"Make this all caps"},{"prompt":"Convert to capital letters"}],
});
