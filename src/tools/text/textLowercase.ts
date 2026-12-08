import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textLowercase","category":"Text","title":"Lowercase text","description":"Convert all letters to lowercase.","icon":"CaseLower",
  aliases: ["Convert to small letters","Make the text lowercase"], keywords: ["lowercase","text"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:lower\s*case|small letters)\b/i],
  examples: [{"prompt":"Lowercase text"},{"prompt":"Convert to small letters"},{"prompt":"Make the text lowercase"}],
});
