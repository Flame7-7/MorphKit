import type { Step } from "./workflow";

function formatJson(text: string, indent: number) {
  try {
    JSON.parse(text);
  } catch {
    throw new Error("Enter valid JSON with quoted keys and no trailing commas.");
  }
  const tokens = text.match(/"(?:\\[\s\S]|[^"\\])*"|[{}\[\],:]|[^\s{}\[\],:"]+/g) ?? [];
  if (!indent) return tokens.join("");
  const output: string[] = [];
  let depth = 0;
  let padding = 0;
  const newline = () => {
    padding += 1 + indent * depth;
    if (padding > 2_000_000) throw new Error("The formatted JSON exceeds the output size limit.");
    return "\n" + " ".repeat(indent * depth);
  };
  // Format the original tokens so large integers and number notation survive round trips.
  for (const [index, token] of tokens.entries()) {
    const previous = tokens[index - 1];
    if (token === "{" || token === "[") {
      output.push(token);
      depth++;
      if (tokens[index + 1] !== "}" && tokens[index + 1] !== "]") output.push(newline());
    } else if (token === "}" || token === "]") {
      depth--;
      if (previous !== "{" && previous !== "[") output.push(newline());
      output.push(token);
    } else if (token === ",") {
      output.push(",", newline());
    } else {
      output.push(token === ":" ? ": " : token);
    }
    if (depth > 200) throw new Error("This JSON exceeds the formatter’s nesting limit of 200 levels.");
  }
  return output.join("");
}

const separators: Record<string, string> = { comma: ", ", space: " ", pipe: " | ", dash: " - " };
const matchPatterns: Record<string, RegExp> = {
  emails: /[\w.!#$%&'*+/=?^{}|~-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}/gi,
  links: /(?:https?:\/\/|www\.)[^\s<>"']+/gi,
  numbers: /[-+]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[-+]?\d+)?/gi,
};

function extractMatches(text: string, kind: string) {
  const matches = text.match(matchPatterns[kind]) ?? [];
  const unique = new Map<string, string>();
  for (const match of matches) {
    const clean = kind === "links" ? match.replace(/[.,;!?]+$/g, "")
      .replace(/\)+$/g, (closing) => closing.slice(0, Math.max(0, (match.match(/\(/g)?.length ?? 0) -
        (match.slice(0, -closing.length).match(/\)/g)?.length ?? 0)))) : match;
    const key = kind === "emails" ? clean.toLowerCase() : clean;
    if (!unique.has(key)) unique.set(key, clean);
  }
  if (!unique.size) throw new Error("No " + kind + " found. Try another input or change what to find.");
  return [...unique.values()].join("\n");
}

function csvToJson(source: string) {
  const text = source.replace(/^\uFEFF/, "");
  const output: string[] = [];
  let keys: string[] | undefined;
  let row: string[] = [];
  let value = "";
  let quoted = false;
  let closed = false;
  let outputSize = 0;
  const finishField = () => { row.push(value); value = ""; closed = false; };
  const finishRow = () => {
    finishField();
    if (!keys) {
      const names = row.map((label, index) => label.trim() || "column_" + (index + 1));
      const reserved = new Set(names);
      const used = new Set<string>();
      keys = names.map((name) => {
        let key = name;
        let next = 2;
        if (used.has(key)) {
          do { key = name + "_" + next++; } while (reserved.has(key) || used.has(key));
        }
        used.add(key);
        return key;
      });
    } else {
      if (row.length !== keys.length) throw new Error("CSV row " + (output.length + 2) + " has a different number of fields than the header.");
      const record = JSON.stringify(Object.fromEntries(keys.map((key, index) => [key, row[index]])));
      outputSize += record.length + 4;
      if (outputSize > 4_000_000) throw new Error("The converted JSON is too large. Try fewer CSV rows.");
      output.push(record);
    }
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else value += char;
    } else if (char === ",") {
      finishField();
    } else if (char === "\r" || char === "\n") {
      finishRow();
      if (char === "\r" && text[i + 1] === "\n") i++;
    } else if (char === '"' && !value && !closed) {
      quoted = true;
    } else {
      if (closed || char === '"') throw new Error("Invalid CSV quoting. Wrap fields in double quotes and escape quotes by doubling them.");
      value += char;
    }
  }
  if (quoted) throw new Error("A quoted CSV field is missing its closing quote.");
  if (row.length || value || closed) finishRow();
  return output.length ? "[\n  " + output.join(",\n  ") + "\n]" : "[]";
}

export async function runText(step: Step, text: string): Promise<string> {
  const lines = () => text ? text.split(/\r\n|[\r\n]/) : [];
  switch (step.tool) {
    case "textCount": {
      const words = new Intl.Segmenter(undefined, { granularity: "word" });
      const characters = new Intl.Segmenter(undefined, { granularity: "grapheme" });
      let wordCount = 0;
      let characterCount = 0;
      for (const segment of words.segment(text)) if (segment.isWordLike) wordCount++;
      for (const segment of characters.segment(text)) characterCount++;
      return ["Words: " + wordCount, "Characters: " + characterCount, "Lines: " + lines().length].join("\n");
    }
    case "textUppercase": return text.toUpperCase();
    case "textLowercase": return text.toLowerCase();
    case "textUnique": return [...new Set(lines())].join("\n");
    case "textSort": return lines().sort(new Intl.Collator().compare).join("\n");
    case "textTitleCase":
      return text.replace(/\p{L}[\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}\p{N}]+)*/gu, (word) =>
        word.toLocaleLowerCase().replace(/^\p{L}/u, (initial) => initial.toLocaleUpperCase()));
    case "textReverse": return lines().reverse().join("\n");
    case "textRemoveEmpty": return lines().filter((line) => line.trim()).join("\n");
    case "textTrim": return lines().map((line) => line.trim().replace(/\s+/gu, " ")).join("\n");
    case "textSlug":
      return text.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
        .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
    case "textNumber": return lines().map((line, index) => (index + 1) + ". " + line).join("\n");
    case "textExtract": return extractMatches(text, String(step.options.kind ?? "emails"));
    case "textJoin": return lines().join(separators[String(step.options.separator ?? "comma")]);
    case "urlEncode": {
      try { return encodeURIComponent(text); }
      catch { throw new Error("The text contains an invalid Unicode character."); }
    }
    case "urlDecode": {
      try { return decodeURIComponent(text); }
      catch { throw new Error("Enter valid URL-encoded text with complete percent escapes such as %20."); }
    }
    case "csvToJson": return csvToJson(text);
    case "jsonFormat": return formatJson(text, Number(step.options.indent));
    case "jsonMinify": return formatJson(text, 0);
    case "base64Encode": {
      const bytes = new TextEncoder().encode(text);
      let binary = "";
      for (let start = 0; start < bytes.length; start += 8192) {
        binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
      }
      return btoa(binary);
    }
    case "base64Decode": {
      try {
        return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(text), (char) => char.charCodeAt(0)));
      } catch {
        throw new Error("Enter Base64 that decodes to valid UTF-8 text.");
      }
    }
    case "sha256": {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    }
    default: throw new Error("Choose a text tool.");
  }
}
