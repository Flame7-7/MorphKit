import { defineTool } from "../types";
import { parseOptions } from "../shared/legacy-options";
export { pdf as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"pdfRotate","category":"PDF","title":"Rotate PDF pages","description":"Rotate every page of each selected PDF.","icon":"RotateCw",
  aliases: ["Rotate a PDF 90 degrees counterclockwise","Turn PDF pages upside down"], keywords: ["rotate","pages"],
  input: "pdfs", output: "pdfs", fields: {"rotation":{"type":"select","label":"Clockwise rotation","values":["90","180","270"],"default":"90"}},
  patterns: [/\b(?:rotate|turn)\b/i],
  context: /\bpdfs?\b/i,
  parseOptions: parseOptions.pdfRotate,
  examples: [{"prompt":"Rotate PDF pages"},{"prompt":"Rotate a PDF 90 degrees counterclockwise"},{"prompt":"Turn PDF pages upside down"}],
});
