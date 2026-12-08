import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"base64Encode","category":"Developer","title":"Encode Base64","description":"Encode UTF-8 text as Base64.","icon":"Binary",
  aliases: ["Turn the text into Base64","Convert text to Base64"], keywords: ["encode","base64"],
  input: "text", output: "text", fields: {},
  patterns: [/\bbase\s*64\b/i],
  exclude: /\b(?:decode|from)\b/i,
  examples: [{"prompt":"Encode Base64"},{"prompt":"Turn the text into Base64"},{"prompt":"Convert text to Base64"}],
});
