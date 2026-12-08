import { defineTool } from "../types";
export { pdf as run } from "../shared/legacy-runs";

export const metadata = defineTool({
  "id":"pdfMerge","category":"PDF","title":"Merge PDFs","description":"Join PDFs in the order you add them.","icon":"Files",
  aliases: ["Join my PDFs","Combine the PDF documents"], keywords: ["merge","pdfs"],
  input: "pdfs", output: "pdfs", fields: {},
  patterns: [/\b(?:merge|combine|join)\b/i],
  context: /\bpdfs?\b/i,
  examples: [{"prompt":"Merge PDFs"},{"prompt":"Join my PDFs"},{"prompt":"Combine the PDF documents"}],
});
