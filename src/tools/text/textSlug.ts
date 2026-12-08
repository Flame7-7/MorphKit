import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textSlug","category":"Text","title":"Slugify text","description":"Make a lowercase URL slug without diacritics.","icon":"Link2",
  aliases: ["Make a URL slug","Slugify this title"], keywords: ["slugify","text"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:slug|slugify)\b/i],
  examples: [{"prompt":"Slugify text"},{"prompt":"Make a URL slug"},{"prompt":"Slugify this title"}],
});
