import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textTrim","category":"Text","title":"Clean whitespace","description":"Trim each line and collapse horizontal spaces.","icon":"AlignLeft",
  aliases: ["Trim the text","Collapse repeated spaces"], keywords: ["clean","whitespace"],
  input: "text", output: "text", fields: {},
  patterns: [/\btrim\b|\b(?:clean(?: up)?|strip|normalize|remove)\b.*\bwhitespace\b|\bcollapse\b.*\bspaces\b/i],
  exclude: /\b(?:video|mp4|gif|audio)\b/i,
  examples: [{"prompt":"Clean whitespace"},{"prompt":"Trim the text"},{"prompt":"Collapse repeated spaces"}],
});
