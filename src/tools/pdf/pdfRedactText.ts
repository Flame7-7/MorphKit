import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfRedactText",
  category: "PDF",
  title: "Redact PDF text",
  description: "Cover matching searchable text. Affected pages are rasterized, so their remaining text is no longer selectable. Pages with annotations or shared graphics can also be rasterized. Inspect the saved PDF.",
  aliases: ["Black out searchable words in a PDF", "Redact a search term in a PDF"],
  keywords: ["pdf", "redact", "search"],
  input: "pdfs",
  output: "pdfs",
  fields: { query: { type: "text", label: "Text to redact", max: 120, default: "", allowEmpty: true } },
  patterns: [/\bredact\b.*\b(?:pdf|text)\b/i],
  examples: [
    { prompt: "Redact PDF text" },
    { prompt: "Black out searchable words in a PDF" },
    { prompt: "Redact a search term in a PDF" },
  ],
  execution: "page",
  beta: true,
});

export const run: RunTool = async (step, data, context) => (await import("../../lib/pdf-redaction")).run(step, data, context);
