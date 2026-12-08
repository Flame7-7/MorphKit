import { requireText, type Options, type RunTool } from "../tools/types";
import { readDelimited, writeDelimited } from "./delimited";

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const hex = (input: Uint8Array) => Array.from(input, (byte) => byte.toString(16).padStart(2, "0")).join("");
const stringify = (value: unknown) => JSON.stringify(value, null, 2) ?? "null";
const json = (value: string): unknown => { try { return JSON.parse(value) as unknown; } catch { throw new Error("Enter valid JSON."); } };
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const sortKeys = (value: unknown, depth = 0): unknown => {
  if (depth > 200) throw new Error("Use JSON with up to 200 levels of nesting.");
  if (Array.isArray(value)) return value.map((entry) => sortKeys(entry, depth + 1));
  if (!isRecord(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortKeys(value[key], depth + 1)]));
};
function base64url(value: string) {
  let binary = "";
  const bytes = encoder.encode(value);
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
function decodeBase64url(value: string) {
  if (!/^[\w-]*={0,2}$/.test(value)) throw new Error("Enter valid Base64URL text.");
  try { return decoder.decode(Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), (char) => char.charCodeAt(0))); }
  catch { throw new Error("Enter valid UTF-8 Base64URL text."); }
}

const entities: Record<string, string> = { "&": "amp", "<": "lt", ">": "gt", '"': "quot", "'": "apos", "\u00a0": "nbsp" };
function unescapeHtml(input: string) {
  return input.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, name: string) => {
    if (name[0] !== "#") return Object.keys(entities).find((char) => entities[char] === name.toLowerCase()) ?? entity;
    const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return code >= 1 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : "�";
  });
}
function jsonCsv(input: unknown) {
  if (!Array.isArray(input) || !input.every(isRecord) || !input.length) throw new Error("Enter a JSON array of objects.");
  const keys = [...new Set(input.flatMap(Object.keys))];
  return writeDelimited([keys, ...input.map((record) => keys.map((key) => {
    const value = record[key];
    return value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  }))], ",");
}
function markdownTable(input: string) {
  const [header, ...body] = readDelimited(input, ",");
  if (!header?.length) throw new Error("Enter a CSV header row.");
  const row = (cells: string[]) => "| " + header.map((_, i) => (cells[i] ?? "").replaceAll("|", "\\|").replace(/\r\n|\r|\n/g, "<br>")).join(" | ") + " |";
  return [row(header), row(header.map(() => "---")), ...body.map(row)].join("\n");
}
function markdownCsv(input: string) {
  const rows = input.trim().split(/\r?\n/).map((line) => line.trim().replace(/^\||(?<!\\)\|$/g, "")
    .split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll("\\|", "|").replace(/<br\s*\/?>/gi, "\n")));
  if (rows.length < 2 || rows[0].length !== rows[1].length || !rows[1].every((cell) => /^:?-{3,}:?$/.test(cell))) {
    throw new Error("Enter a Markdown pipe table with a separator row.");
  }
  return writeDelimited([rows[0], ...rows.slice(2)], ",");
}

function baseConversion(input: string, options: Options) {
  const from = Number(options.from);
  const to = Number(options.to);
  const source = input.trim().toLowerCase();
  if (!/^-?[a-z\d]{1,1000}$/.test(source)) throw new Error("Enter a whole number up to 1,000 digits.");
  let value = 0n;
  for (const char of source.replace(/^-/, "")) {
    const digit = parseInt(char, 36);
    if (digit >= from) throw new Error("A digit is out of range for the input base.");
    value = value * BigInt(from) + BigInt(digit);
  }
  return (source.startsWith("-") ? -value : value).toString(to);
}

const romanValues = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]] as const;
function toRoman(value: number) {
  if (!Number.isInteger(value) || value < 1 || value > 3999) throw new Error("Use a whole number from 1 to 3,999.");
  let remaining = value;
  let result = "";
  for (const [size, symbol] of romanValues) { const groups = Math.floor(remaining / size); result += symbol.repeat(groups); remaining %= size; }
  return result;
}
function fromRoman(input: string) {
  const value = input.trim().toUpperCase();
  if (!/^(?=[MDCLXVI]+$)M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(value)) {
    throw new Error("Enter a Roman numeral from I to MMMCMXCIX.");
  }
  let rest = value;
  let result = 0;
  for (const [size, symbol] of romanValues) { while (rest.startsWith(symbol)) { result += size; rest = rest.slice(symbol.length); } }
  return result;
}

function crc32(input: Uint8Array) {
  let crc = -1;
  for (const byte of input) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc >>> 1 ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ((crc ^ -1) >>> 0).toString(16).padStart(8, "0");
}

function parseXml(input: string, api: typeof import("fast-xml-parser"), preserveOrder = false): unknown {
  if (/<!DOCTYPE|<!ENTITY/i.test(input)) throw new Error("XML document types and custom entities are unsupported.");
  if (api.XMLValidator.validate(input) !== true) throw new Error("Enter well-formed XML.");
  return new api.XMLParser({ ignoreAttributes: false, preserveOrder, processEntities: false, parseTagValue: false }).parse(input) as unknown;
}

function htmlToMarkdown(input: string) {
  return unescapeHtml(input.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<h([1-6])\b[^>]*>/gi, (_, n: string) => "\n\n" + "#".repeat(Number(n)) + " ")
    .replace(/<\/(?:p|h[1-6]|div|li)>|<br\s*\/?>/gi, "\n")
    .replace(/<(?:strong|b)>|<\/(?:strong|b)>/gi, "**").replace(/<(?:em|i)>|<\/(?:em|i)>/gi, "_")
    .replace(/<li\b[^>]*>/gi, "- ").replace(/<[^<>]*>/g, "")).trim().replace(/\n{3,}/g, "\n\n");
}

function compactCss(input: string) {
  const bits = input.match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\/|[{}:;,]|\s+|[^"'{}:;,\s/]+|\//g);
  if (!bits || bits.join("") !== input) throw new Error("Check for unclosed CSS strings or escaped characters.");
  let output = "";
  let space = false;
  for (const token of bits) {
    if (token.startsWith("/*") && !token.startsWith("/*!")) { space = true; continue; }
    if (/^\s+$/.test(token)) { space = true; continue; }
    if (space && output && !/[{;:,}]$/.test(output) && !/^[{;:,}]/.test(token)) output += " ";
    output += token;
    space = false;
  }
  return output;
}

function regexTester(source: string, pattern: string, flags: string) {
  if (source.length > 40_000 || pattern.length > 160 ||
    /\\[1-9]|\(\?[:=!<]|\)[+*?{]/.test(pattern)) throw new Error("Use at most 40,000 characters and a simple pattern with no lookarounds, backreferences, or quantified groups.");
  try {
    const matches = [...source.matchAll(new RegExp(pattern, flags + "g"))].slice(0, 200);
    return matches.length ? matches.map((match) => String(match.index) + ": " + match[0]).join("\n") : "No matches";
  } catch { throw new Error("Enter a valid JavaScript regular expression."); }
}

export const run: RunTool = async (step, data) => {
  const id: string = step.tool;
  if (id === "hashHmac") {
    if (data.kind !== "textPair" || !data.first.length) throw new Error("Enter the secret first and the message second.");
    const key = await crypto.subtle.importKey("raw", encoder.encode(data.first), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signed = await crypto.subtle.sign("HMAC", key, encoder.encode(data.second));
    return { kind: "text", text: hex(new Uint8Array(signed)) };
  }
  const input = requireText(data);
  const options = step.options;
  let text: string;
  switch (id) {
    case "base64UrlEncode": text = base64url(input); break;
    case "base64UrlDecode": text = decodeBase64url(input); break;
    case "htmlEntitiesEncode": text = input.replace(/[&<>"'\u00a0]/g, (char) => "&" + entities[char] + ";"); break;
    case "htmlEntitiesDecode": text = unescapeHtml(input); break;
    case "jsonValidate": json(input); text = "Valid JSON"; break;
    case "jsonSortKeys": text = stringify(sortKeys(json(input))); break;
    case "jsonEscape": text = JSON.stringify(input); break;
    case "jsonUnescape": {
      const value = json(input);
      if (typeof value !== "string") throw new Error("Enter a quoted JSON string.");
      text = value; break;
    }
    case "jsonStats": {
      const value = json(input);
      const kind = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
      const items = Array.isArray(value) ? value.length : isRecord(value) ? Object.keys(value).length : 0;
      text = "Type: " + kind + "\nTop-level items: " + items + "\nUTF-8 bytes: " + encoder.encode(input).length;
      break;
    }
    case "jsonPointer": {
      let value = json(input);
      const path = String(options.path);
      if (!path.startsWith("/")) throw new Error("Use a JSON Pointer that starts with /.");
      for (const piece of path.slice(1).split("/")) {
        const key = piece.replaceAll("~1", "/").replaceAll("~0", "~");
        if (Array.isArray(value) && /^(?:0|[1-9]\d*)$/.test(key)) value = value[Number(key)];
        else if (isRecord(value) && Object.hasOwn(value, key)) value = value[key];
        else value = undefined;
        if (value === undefined) throw new Error("No JSON value was found at that pointer.");
      }
      text = stringify(value); break;
    }
    case "jsonToYaml":
    case "yamlToJson": {
      const yaml = await import("js-yaml");
      text = id === "jsonToYaml" ? yaml.dump(json(input), { noRefs: true }) : stringify(yaml.load(input, { schema: yaml.JSON_SCHEMA }));
      break;
    }
    case "jsonToCsv": text = jsonCsv(json(input)); break;
    case "csvToTsv": text = writeDelimited(readDelimited(input, ","), "\t"); break;
    case "tsvToCsv": text = writeDelimited(readDelimited(input, "\t"), ","); break;
    case "csvToMarkdown": text = markdownTable(input); break;
    case "markdownToCsv": text = markdownCsv(input); break;
    case "xmlFormat":
    case "xmlMinify":
    case "xmlToJson":
    case "jsonToXml": {
      const lib = await import("fast-xml-parser");
      const preserveOrder = id === "xmlFormat" || id === "xmlMinify";
      if (id === "xmlToJson") text = stringify(parseXml(input, lib));
      else {
        const value = id === "jsonToXml" ? json(input) : parseXml(input, lib, preserveOrder);
        if (!preserveOrder && (!isRecord(value) || Object.keys(value).length !== 1)) throw new Error("Use a JSON object with one root element.");
        text = new lib.XMLBuilder({ preserveOrder, format: id !== "xmlMinify", ignoreAttributes: false,
          suppressEmptyNode: true }).build(value).trim();
      }
      break;
    }
    case "htmlFormat":
    case "cssFormat":
    case "jsFormat": {
      const prettier = await import("prettier/standalone");
      if (id === "htmlFormat") text = await prettier.format(input, { parser: "html", plugins: [await import("prettier/plugins/html")] });
      else if (id === "cssFormat") text = await prettier.format(input, { parser: "css", plugins: [await import("prettier/plugins/postcss")] });
      else text = await prettier.format(input, { parser: "babel", plugins: await Promise.all([import("prettier/plugins/babel"), import("prettier/plugins/estree")]) });
      break;
    }
    case "htmlMinify": text = input.trim().replace(/<!--(?!\[if)[\s\S]*?-->/g, "").replace(/>\s+(?=<\/?(?:html|head|body|div|section|p|main|header|footer)\b)/gi, ">"); break;
    case "cssMinify": text = compactCss(input); break;
    case "jsMinify": {
      const { minify } = await import("terser");
      text = (await minify(input, { compress: false, mangle: false })).code ?? "";
      break;
    }
    case "sqlFormat": {
      const tokens = input.match(/'(?:(?:'')|[^'])*'|"(?:(?:"")|[^"])*"|--[^\n]*|\/\*[\s\S]*?\*\/|[\w]+|[^\w]/g) ?? [];
      const output = tokens.map((token) => /^(select|from|where|having|limit|union|values|set|join)$/i.test(token) ? "\n" + token.toUpperCase() :
        /^(and|or|as|by|group|order|insert|update|delete|into)$/i.test(token) ? token.toUpperCase() : token);
      text = output.join("").replace(/[ \t]+\n/g, "\n").trim();
      break;
    }
    case "sha1":
    case "sha384":
    case "sha512": {
      const algorithm = { sha1: "SHA-1", sha384: "SHA-384", sha512: "SHA-512" }[id];
      text = hex(new Uint8Array(await crypto.subtle.digest(algorithm, encoder.encode(input))));
      break;
    }
    case "md5": {
      const { md5 } = await import("@noble/hashes/legacy.js");
      text = hex(md5(encoder.encode(input))); break;
    }
    case "crc32": text = crc32(encoder.encode(input)); break;
    case "jwtDecode": {
      const parts = input.trim().split(".");
      if (parts.length !== 3) throw new Error("Enter a compact JWT with three segments.");
      text = stringify({ header: json(decodeBase64url(parts[0])), payload: json(decodeBase64url(parts[1])) }); break;
    }
    case "queryToJson": {
      const params = new URLSearchParams(input.trim());
      text = stringify(Object.fromEntries([...new Set(params.keys())].map((key) => {
        const all = params.getAll(key);
        return [key, all.length === 1 ? all[0] : all];
      })));
      break;
    }
    case "jsonToQuery": {
      const value = json(input);
      if (!isRecord(value)) throw new Error("Enter a JSON object.");
      const params = new URLSearchParams();
      for (const [key, item] of Object.entries(value)) {
        for (const element of Array.isArray(item) ? item : [item]) {
          if (element && typeof element === "object") throw new Error("Use flat query values.");
          params.append(key, String(element ?? ""));
        }
      }
      text = params.toString(); break;
    }
    case "parseUrl": {
      let url: URL;
      try { url = new URL(input.trim()); } catch { throw new Error("Enter an absolute URL with a scheme."); }
      text = stringify({ protocol: url.protocol, hostname: url.hostname, port: url.port, path: url.pathname, query: url.search, fragment: url.hash }); break;
    }
    case "parseUserAgent": {
      const browser = /(?:edg|opr|firefox|chrome|version)\/[\d.]+/i.exec(input)?.[0] ?? "Unknown";
      const system = /(?:Windows NT [\d.]+|Android [\d.]+|iPhone OS [\d_]+|Mac OS X [\d_]+|Linux)/i.exec(input)?.[0] ?? "Unknown";
      text = "Browser token: " + browser + "\nPlatform token: " + system; break;
    }
    case "regexTester": text = regexTester(input, String(options.pattern), options.caseSensitive === "no" ? "i" : ""); break;
    case "regexEscape": text = input.replace(/[.*+?^$\{\}()[\]\\|]/g, "\\$&"); break;
    case "regexExplain": {
      const entries: Record<string, string> = { "^": "start of input", "$": "end of input", ".": "any non-newline character",
        "\\d": "decimal digit", "\\w": "word character", "\\s": "whitespace", "*": "zero or more", "+": "one or more", "?": "optional or modifier",
        "[": "start of character class", "]": "end of character class", "|": "alternation", "(": "start of group", ")": "end of group" };
      text = (input.match(/\\.|./gs) ?? []).map((token) => token + ": " + (entries[token] ?? "literal or escape")).join("\n"); break;
    }
    case "markdownToHtml": {
      const { marked } = await import("marked");
      text = marked.parse(input, { async: false }); break;
    }
    case "htmlToMarkdown": text = htmlToMarkdown(input); break;
    case "cronExplain": {
      const parts = input.trim().split(/\s+/);
      const labels = ["Minute", "Hour", "Day of month", "Month", "Day of week"];
      if (parts.length !== 5 || parts.some((part) => !/^(?:\*|\d+)(?:-\d+)?(?:\/[1-9]\d*)?(?:,\d+(-\d+)?)*$/.test(part))) {
        throw new Error("Enter five numeric cron fields, such as 0 9 * * 1-5.");
      }
      text = parts.map((part, index) => labels[index] + ": " + (part === "*" ? "every value" : part)).join("\n"); break;
    }
    case "timestampToDate": {
      if (!/^-?\d{1,16}$/.test(input.trim())) throw new Error("Enter an integer Unix timestamp.");
      const milliseconds = Number(input) * (options.unit === "seconds" ? 1000 : 1);
      const date = new Date(milliseconds);
      if (isNaN(date.getTime())) throw new Error("Timestamp is outside the valid date range.");
      text = date.toISOString(); break;
    }
    case "dateToTimestamp": {
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(input.trim())) throw new Error("Enter an ISO date-time with an explicit UTC offset.");
      const stamp = Date.parse(input.trim());
      if (!Number.isFinite(stamp)) throw new Error("Enter a valid ISO date-time.");
      text = String(options.unit === "seconds" ? Math.floor(stamp / 1000) : stamp); break;
    }
    case "numberBase": text = baseConversion(input, options); break;
    case "toRoman": text = toRoman(Number(input)); break;
    case "fromRoman": text = String(fromRoman(input)); break;
    case "pixelUnits": {
      const value = input.trim().match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*(px|rem|em)$/i);
      if (!value) throw new Error("Enter a CSS length like 24px, 2rem, or 1.5em.");
      const amount = Number(value[1]) * (value[2] === "px" ? 1 : Number(options.root));
      text = Number((options.to === "px" ? amount : amount / Number(options.root)).toPrecision(10)) + String(options.to); break;
    }
    default: throw new Error("Choose a developer tool.");
  }
  if (text.length > 4_000_000) throw new Error("The result exceeds the text output limit.");
  return { kind: "text", text };
};
