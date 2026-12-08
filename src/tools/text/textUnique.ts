import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textUnique","category":"Text","title":"Remove duplicate lines","description":"Keep the first instance of each exact line.","icon":"ListFilter",
  aliases: ["Remove duplicates","Deduplicate the lines"], keywords: ["remove","duplicate","lines"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:dedup(?:licate)?|unique lines|duplicate lines|remove duplicates)\b/i],
  examples: [{"prompt":"Remove duplicate lines"},{"prompt":"Remove duplicates"},{"prompt":"Deduplicate the lines"}],
});
