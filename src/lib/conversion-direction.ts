import type { ToolId } from "./tools";

const conversions: Readonly<Record<string, ToolId>> = {
  "json:yaml": "jsonToYaml", "yaml:json": "yamlToJson",
  "html:markdown": "htmlToMarkdown", "markdown:html": "markdownToHtml",
  "csv:json": "csvToJson", "json:csv": "jsonToCsv",
  "csv:tsv": "csvToTsv", "tsv:csv": "tsvToCsv",
  "csv:markdown": "csvToMarkdown", "markdown:csv": "markdownToCsv",
  "json:xml": "jsonToXml", "xml:json": "xmlToJson",
};
const direction = /\b(json|ya?ml|html|markdown|csv|tsv|xml)\b(?:\s+(?:data|file|table|format))?\s+(to|into|from)\s+(?:an?\s+)?(json|ya?ml|html|markdown|csv|tsv|xml)\b/gi;

export function conversionDirection(text: string) {
  const hits = new Set<ToolId>();
  for (const [, first, via, second] of text.matchAll(direction)) {
    const a = first.toLowerCase().replace(/^yml$/, "yaml");
    const b = second.toLowerCase().replace(/^yml$/, "yaml");
    const id = conversions[via.toLowerCase() === "from" ? b + ":" + a : a + ":" + b];
    if (id) hits.add(id);
  }
  return hits.size === 1 ? hits.values().next().value : undefined;
}
