import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { text as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"textJoin","category":"Text","title":"Join lines","description":"Join lines on one line with a separator.","icon":"AlignLeft",
  aliases: ["Join with commas","Make it comma separated"], keywords: ["join","lines"],
  input: "text", output: "text", fields: {"separator":{"type":"select","label":"Separator","values":["comma","space","pipe","dash"],"default":"comma"}},
  patterns: [/\b(?:join|merge|combine)\b.*\b(?:lines|with (?:commas?|spaces?|pipes?|dashes?))\b|\bcomma[- ]separated\b|\bone line\b/i],
  parseOptions: parseOptions.textJoin,
  examples: [{"prompt":"Join lines"},{"prompt":"Join with commas"},{"prompt":"Make it comma separated"}],
});
