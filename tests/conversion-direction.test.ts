import { equal } from "node:assert/strict";
import { test } from "node:test";
import { classifyLocal } from "../src/lib/intent";

const pairs = [
  ["JSON", "YAML", "jsonToYaml", "yamlToJson"],
  ["HTML", "Markdown", "htmlToMarkdown", "markdownToHtml"],
  ["CSV", "JSON", "csvToJson", "jsonToCsv"],
  ["CSV", "TSV", "csvToTsv", "tsvToCsv"],
  ["CSV", "Markdown", "csvToMarkdown", "markdownToCsv"],
  ["JSON", "XML", "jsonToXml", "xmlToJson"],
] as const;

for (const [a, b, forward, reverse] of pairs) {
  for (const [prompt, expected] of [
    [`translate ${a} data into ${b}`, forward], [`make ${a} from ${b}`, reverse],
    [`${a} to ${b}`, forward], [`${b} to ${a}`, reverse],
  ]) test(prompt, () => equal(classifyLocal(prompt).steps[0].tool, expected));
}
