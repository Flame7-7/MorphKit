import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textReverse","category":"Text","title":"Reverse lines","description":"Reverse the order of lines.","icon":"ArrowDownUp",
  aliases: ["Flip the lines","Reverse line order"], keywords: ["reverse","lines"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:reverse|flip)\b.*\b(?:lines|line order)\b|\blines\b.*\b(?:reverse|backwards)\b/i],
  examples: [{"prompt":"Reverse lines"},{"prompt":"Flip the lines"},{"prompt":"Reverse line order"}],
});
