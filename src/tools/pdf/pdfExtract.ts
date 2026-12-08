import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { pdf as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"pdfExtract","category":"PDF","title":"Extract PDF pages","description":"Save selected pages as a new PDF.","icon":"Scissors",
  aliases: ["Extract PDF pages 1–3, 5","Keep pages 2–4"], keywords: ["extract","pages"],
  input: "pdfs", output: "pdfs", fields: {"pages":{"type":"text","label":"Pages, e.g. 1–3, 5","max":300,"default":"1"}},
  patterns: [/\b(?:extract|keep|select)\b.*\b(?:pages?|pdfs?)\b/i],
  parseOptions: parseOptions.pdfExtract,
  examples: [{"prompt":"Select PDF pages 1"},{"prompt":"Extract PDF pages 1–3, 5"},{"prompt":"Keep pages 2–4"}],
});
