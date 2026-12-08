import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"sha256","category":"Developer","title":"Hash text","description":"Create a SHA-256 digest from text.","icon":"Fingerprint",
  aliases: ["Hash my text","Calculate SHA-256"], keywords: ["hash","text"],
  input: "text", output: "text", fields: {},
  patterns: [/\bsha[- ]?256\b|\bhash (?:my |the )?text\b/i],
  examples: [{"prompt":"Hash text"},{"prompt":"Hash my text"},{"prompt":"Calculate SHA-256"}],
});
