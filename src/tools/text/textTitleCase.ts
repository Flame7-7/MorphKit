import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textTitleCase","category":"Text","title":"Title case","description":"Capitalize the start of each word.","icon":"CaseUpper",
  aliases: ["Capitalize each word","Make the heading title-case"], keywords: ["title","case"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:title[- ]case|capitali[sz]e)\b/i],
  examples: [{"prompt":"Title case"},{"prompt":"Capitalize each word"},{"prompt":"Make the heading title-case"}],
});
