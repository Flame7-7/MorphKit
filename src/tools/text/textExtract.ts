import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textExtract","category":"Text","title":"Extract matches","description":"Find unique emails, links, or numbers in text.","icon":"ScanText",
  aliases: ["Extract emails","Find URLs"], keywords: ["extract","matches"],
  input: "text", output: "text", fields: {"kind":{"type":"select","label":"Find","values":["emails","links","numbers"],"default":"emails"}},
  patterns: [/\b(?:extract|find|pull|collect)\b.*\b(?:e-?mails?|links?|urls?|numbers?)\b/i],
  exclude: /\bpage numbers?\b/i,
  parseOptions: parseOptions.textExtract,
  examples: [{"prompt":"Extract matches"},{"prompt":"Extract emails"},{"prompt":"Find URLs"}],
});
