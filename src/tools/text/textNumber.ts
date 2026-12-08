import { defineTool } from "../types";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textNumber","category":"Text","title":"Number lines","description":"Prefix each line with its line number.","icon":"ListOrdered",
  aliases: ["Number the lines","Add line numbers"], keywords: ["number","lines"],
  input: "text", output: "text", fields: {},
  patterns: [/\b(?:number\b.*\blines|line numbers)\b/i],
  examples: [{"prompt":"Number lines"},{"prompt":"Number the lines"},{"prompt":"Add line numbers"}],
});
