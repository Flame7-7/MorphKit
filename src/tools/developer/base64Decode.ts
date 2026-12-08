import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"base64Decode","category":"Developer","title":"Decode Base64","description":"Read Base64-encoded UTF-8 text.","icon":"Binary",
  aliases: ["Read from Base64","Decode a Base64 string"], keywords: ["decode","base64"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:decode|from)\b.*\bbase\s*64\b|\bbase\s*64\b.*\bdecode\b/i],
  examples: [{"prompt":"Decode Base64"},{"prompt":"Read from Base64"},{"prompt":"Decode a Base64 string"}],
});
