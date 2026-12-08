import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textCount","category":"Text","title":"Count words","description":"Get word, character and line counts.","icon":"ListOrdered",
  aliases: ["Count all the words","Word count for this text"], keywords: ["count","words"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:word count|count (?:\w+ ){0,2}words|count (?:\w+ ){0,2}characters)\b/i],
  examples: [{"prompt":"Count words"},{"prompt":"Count all the words"},{"prompt":"Word count for this text"}],
});
