import { requireText, type Options, type RunTool } from "../tools/types";

type Transform = (text: string, options: Options) => string;
const lines = (text: string) => text.split(/\r\n|\r|\n/);
const words = (text: string) => text.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’]*/gu) ?? [];
const letters = (text: string) => [...text];
const folds = (text: string) => text.replace(/([\p{Ll}\d])(\p{Lu})/gu, "$1 $2").replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2")
  .split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((word) => word.toLowerCase());
const capital = (word: string) => word.replace(/^\p{L}/u, (initial) => initial.toUpperCase());
const sorted = (text: string, compare: (a: string, b: string) => number) => lines(text).sort(compare).join("\n");
const count = (length: number) => new Intl.NumberFormat("en", { useGrouping: false }).format(length);
const frequency = (text: string) => {
  const counts = new Map<string, number>();
  for (const word of words(text.toLowerCase())) counts.set(word, (counts.get(word) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([word, value]) => word + "\t" + value).join("\n");
};

function wrap(text: string, width: number) {
  return lines(text).map((line) => {
    const chunks: string[] = [];
    let row = "";
    for (const word of line.split(/\s+/u)) {
      if (row && row.length + word.length + 1 > width) { chunks.push(row); row = ""; }
      row += (row ? " " : "") + word;
    }
    return [...chunks, row].join("\n");
  }).join("\n");
}

function shuffle(text: string) {
  const output = lines(text);
  for (let i = output.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [output[i], output[j]] = [output[j], output[i]];
  }
  return output.join("\n");
}

function collect(text: string, pattern: RegExp) {
  const matches = [...new Set(text.match(pattern) ?? [])];
  if (!matches.length) throw new Error("No matches in this text.");
  return matches.join("\n");
}

function markupText(input: string) {
  return input.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/?[a-z][^<>]*>/gi, "")
    .replace(/&(lt|gt|amp|quot|apos);/g, (entity) => ({ "&lt;": "<", "&gt;": ">", "&amp;": "&", "&quot;": '"', "&apos;": "'" }[entity] ?? entity));
}

const flipped = "ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz";
const transform: Record<string, Transform> = {
  textSentenceCase: (s) => s.toLowerCase().replace(/(^|[.!?]+\s+)(\p{L})/gu, (_, start: string, char: string) => start + char.toUpperCase()),
  textCamelCase: (s) => folds(s).map((word, index) => index ? capital(word) : word).join(""),
  textPascalCase: (s) => folds(s).map(capital).join(""),
  textSnakeCase: (s) => folds(s).join("_"),
  textKebabCase: (s) => folds(s).join("-"),
  textConstantCase: (s) => folds(s).join("_").toUpperCase(),
  textDotCase: (s) => folds(s).join("."),
  textAlternatingCase: (s) => { let index = 0; return s.replace(/\p{L}/gu, (char) => index++ % 2 ? char.toUpperCase() : char.toLowerCase()); },
  textSwapCase: (s) => s.replace(/\p{L}/gu, (char) => char === char.toUpperCase() ? char.toLowerCase() : char.toUpperCase()),
  textReverseCharacters: (s) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map((part) => part.segment).reverse().join(""),
  textReverseWords: (s) => s.trim().split(/\s+/u).reverse().join(" "),
  textSortDescending: (s) => sorted(s, (a, b) => b.localeCompare(a)),
  textSortLength: (s) => sorted(s, (a, b) => a.length - b.length),
  textSortNumeric: (s) => sorted(s, new Intl.Collator("en", { numeric: true }).compare),
  textShuffle: shuffle,
  textCollapseSpaces: (s) => s.replace(/[^\S\r\n]+/gu, " "),
  textRemoveBreaks: (s) => lines(s).join(" "),
  textWrap: (s, o) => wrap(s, Number(o.width)),
  textPrefix: (s, o) => lines(s).map((line) => o.prefix + line).join("\n"),
  textSuffix: (s, o) => lines(s).map((line) => line + o.suffix).join("\n"),
  textQuote: (s) => lines(s).map((line) => "> " + line).join("\n"),
  textReplace: (s, o) => s.replaceAll(String(o.find), () => String(o.replacement)),
  textRemovePunctuation: (s) => s.replace(/\p{P}/gu, ""),
  textRemoveDigits: (s) => s.replace(/\p{Nd}/gu, ""),
  textRemoveAccents: (s) => s.normalize("NFD").replace(/\p{M}/gu, ""),
  textStripHtml: markupText,
  textHashtags: (s) => collect(s, /#[\p{L}\p{N}_]+/gu),
  textMentions: (s) => collect(s, /(?<![\p{L}\p{N}._-])@[\p{L}\p{N}_]+/gu),
  textCountLines: (s) => count(lines(s).length),
  textCountCharacters: (s) => count([...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].length),
  textCountSentences: (s) => count([...new Intl.Segmenter("en", { granularity: "sentence" }).segment(s)].filter((part) => part.segment.trim()).length),
  textReadingTime: (s) => Math.max(1, Math.ceil(words(s).length / 225)) + " min",
  textWordFrequency: frequency,
  textLongestLine: (s) => lines(s).reduce((a, b) => b.length > a.length ? b : a),
  textShortestLine: (s) => lines(s).reduce((a, b) => b.length < a.length ? b : a),
  textTruncate: (s, o) => letters(s).slice(0, Number(o.length)).join(""),
  textPad: (s, o) => s.padEnd(Number(o.length), String(o.character)),
  textSplit: (s, o) => s.split(String(o.delimiter)).map((part) => part.trim()).join("\n"),
  textRepeat: (s, o) => {
    const amount = Number(o.times);
    if (s.length * amount > 2_000_000) throw new Error("The repeated text would be too large.");
    return Array.from({ length: amount }, () => s).join("\n");
  },
  textUnicodeBold: (s) => s.replace(/[A-Za-z0-9]/g, (char) => {
    const code = char.charCodeAt(0);
    return String.fromCodePoint(code < 58 ? 0x1d7ce + code - 48 : code < 91 ? 0x1d400 + code - 65 : 0x1d41a + code - 97);
  }),
  textUpsideDown: (s) => letters(s.toLowerCase()).reverse().map((char) => char >= "a" && char <= "z" ? flipped[char.charCodeAt(0) - 97] : char).join(""),
};

function diffLines(first: string, second: string) {
  const left = first ? lines(first) : [];
  const right = second ? lines(second) : [];
  if (left.length > 1000 || right.length > 1000) throw new Error("Compare at most 1,000 lines per input.");
  const width = right.length + 1;
  const table = new Uint16Array((left.length + 1) * width);
  for (let i = left.length - 1; i >= 0; i--) {
    for (let j = right.length - 1; j >= 0; j--) {
      table[i * width + j] = left[i] === right[j] ? table[(i + 1) * width + j + 1] + 1 :
        Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }
  const result: string[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length || j < right.length) {
    if (i < left.length && j < right.length && left[i] === right[j]) { result.push("  " + left[i]); i++; j++; }
    else if (i < left.length && (j === right.length || table[(i + 1) * width + j] >= table[i * width + j + 1])) result.push("- " + left[i++]);
    else result.push("+ " + right[j++]);
  }
  return result.join("\n");
}

export const run: RunTool = async (step, data) => {
  const id: string = step.tool;
  if (id === "textDiff") {
    if (data.kind !== "textPair") throw new Error("Add two texts to compare.");
    return { kind: "text", text: diffLines(data.first, data.second) };
  }
  const operation = transform[step.tool];
  if (!operation) throw new Error("Choose a text transformation.");
  return { kind: "text", text: operation(requireText(data), step.options) };
};
