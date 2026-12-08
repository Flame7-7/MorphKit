import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"urlDecode","category":"Developer","title":"URL decode","description":"Decode percent escapes in text.","icon":"Link2",
  aliases: ["Decode the URL","Unescape the URL"], keywords: ["decode"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:urls?|percent)\b.*\b(?:decode|decoding|unescape)\b|\b(?:decode|decoding|unescape)\b.*\b(?:urls?|percent)\b/i],
  examples: [{"prompt":"URL decode"},{"prompt":"Decode the URL"},{"prompt":"Unescape the URL"}],
});
