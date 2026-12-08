import { defineTool } from "../types";
export { pdfText as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"pdfText","category":"PDF","title":"Extract PDF text","description":"Read text, using English OCR on image-only pages.","icon":"ScanText",
  aliases: ["Extract text from PDF","Read the words in a scanned PDF"], keywords: ["extract","text"],
  input: "pdfs", output: "text", fields: {},
  patterns: [/\b(?:extract|pull|read|recognize|recognise|copy|get|convert)\b.*\b(?:text|words)\b.*\bpdfs?\b|\bocr\b.*\bpdfs?\b/i],
  execution: "page",
  examples: [{"prompt":"Extract PDF text"},{"prompt":"Extract text from PDF"},{"prompt":"Read the words in a scanned PDF"}],
});
