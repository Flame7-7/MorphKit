import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textSort","category":"Text","title":"Sort lines","description":"Put lines in ascending alphabetical order.","icon":"ArrowDownAZ",
  aliases: ["Alphabetize these lines","Sort the lines A-Z"], keywords: ["sort","lines"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:sort|alphabetiz[es])\b/i],
  exclude: /\b(?:descending|reverse|json|csv)\b/i,
  examples: [{"prompt":"Sort lines"},{"prompt":"Alphabetize these lines"},{"prompt":"Sort the lines A-Z"}],
});
