import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"urlEncode","category":"Developer","title":"URL encode","description":"Percent-encode a URL component.","icon":"Link2",
  aliases: ["Encode the URL","Percent encoding"], keywords: ["encode"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:urls?|percent)\b.*\b(?:encode|encoding|escape)\b|\b(?:encode|encoding|escape)\b.*\b(?:urls?|percent)\b/i],
  examples: [{"prompt":"URL encode"},{"prompt":"Encode the URL"},{"prompt":"Percent encoding"}],
});
