import { readDelimited, writeDelimited } from "./delimited";

export const MAX_SOURCE = 200_000;
export const MAX_ROWS = 5_000;
export const MAX_COLUMNS = 40;
export const MAX_CELLS = 40_000;

export function parseTree(input: string) {
  if (input.length > MAX_SOURCE) throw new Error("Use up to 200,000 characters.");
  const value: unknown = JSON.parse(input);
  let size = 0;
  function check(node: unknown, level: number) {
    if (level > 40 || ++size > 3000) throw new Error("The tree supports up to 3,000 nodes and 40 levels.");
    if (node !== null && typeof node === "object") {
      for (const child of Object.values(node)) check(child, level + 1);
    } else if (typeof node === "number" && !Number.isFinite(node)) throw new Error("A number is outside the supported range.");
  }
  check(value, 0);
  return { value, size };
}

export function importSheet(source: string) {
  const text = source.replace(/^\uFEFF/, "");
  if (text.length > MAX_SOURCE) throw new Error("Import at most 200,000 characters.");
  let cells: string[][];
  if (text.trimStart().startsWith("[")) {
    const items: unknown = JSON.parse(text);
    if (!Array.isArray(items) || !items.length || !items.every((row): row is Record<string, unknown> =>
      !!row && typeof row === "object" && !Array.isArray(row))) throw new Error("Use a JSON array of objects.");
    const header = [...new Set(items.flatMap(Object.keys))];
    if (items.length > MAX_ROWS || header.length > MAX_COLUMNS || items.length * header.length > MAX_CELLS)
      throw new Error("Use at most 5,000 rows, 40 columns and 40,000 cells.");
    cells = [header, ...items.map(row => header.map(key => {
      if (!Object.hasOwn(row, key)) return "";
      const value = row[key];
      return typeof value === "string" ? value : JSON.stringify(value);
    }))];
  } else {
    let quoted = false, separator = ",";
    for (const char of text) {
      if (char === '"') quoted = !quoted;
      if (!quoted && char === "\t") { separator = "\t"; break; }
      if (!quoted && /[,\r\n]/.test(char)) break;
    }
    cells = readDelimited(text, separator);
  }
  const columns = cells[0]?.length;
  if (!columns) throw new Error("Enter column names on the first line.");
  if (columns > MAX_COLUMNS || cells.length > MAX_ROWS + 1 || columns * (cells.length - 1) > MAX_CELLS)
    throw new Error("Use at most 5,000 rows, 40 columns and 40,000 cells.");
  const bad = cells.findIndex(row => row.length !== columns);
  if (bad >= 0) throw new Error("Row " + (bad + 1) + " needs " + columns + " columns.");
  return cells;
}

export function serializeSheet(cells: string[][]) {
  // Preserve tabs, blank rows and column names beginning with "[" on re-import.
  return cells.map(row => row.map(cell =>
    !cell || /[\t,\r\n"]|^\s*\[/.test(cell) ? '"' + cell.replaceAll('"','""') + '"' : cell
  ).join(",")).join("\n");
}

export function duplicateRows(cells: string[][], column: number) {
  const seen = new Set<string>();
  const duplicates = new Set<number>();
  cells.forEach((row, index) => {
    if (!index) return;
    const key = column < 0 ? JSON.stringify(row) : row[column];
    if (seen.has(key)) duplicates.add(index);
    seen.add(key);
  });
  return duplicates;
}

export function safeCsv(cells: string[][]) {
  // Protect cells opened by spreadsheet programs without changing ordinary signed numbers.
  return writeDelimited(cells.map(row => row.map(value =>
    /^\s*[=+@\-＝＋－＠]/u.test(value) && !/^[+-]?\d+(?:\.\d+)?$/.test(value) ? "'" + value : value)), ",");
}

export function contrastRatio(foreground: string, background: string) {
  const luminance = (hex: string) => {
    if (!/^#[\da-f]{6}$/i.test(hex)) throw new Error("Enter a six-digit HEX color.");
    const [r, g, b] = [1, 3, 5].map(offset => {
      const v = parseInt(hex.slice(offset, offset + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const a = luminance(foreground), b = luminance(background);
  return (Math.max(a,b) + 0.05) / (Math.min(a,b) + 0.05);
}

export type RegexRequest = { pattern:string; input:string; flags:string; replacement:string };
export type RegexReport = {matches: {position:number; value:string; groups:string[]}[]; output:string; error?:string};

// Called in a disposable worker. A time budget on the main thread also bounds pathological expressions.
export function testExpression({pattern,input,flags,replacement}: RegexRequest): RegexReport {
  if (!pattern || pattern.length > 512 || input.length > 40_000 || replacement.length > 256)
    throw new Error("Enter a pattern up to 512 characters and up to 40,000 characters of source.");
  const re = new RegExp(pattern, flags);
  const matches: RegexReport["matches"] = [];
  let output = "", last = 0;
  const found = re.global ? input.matchAll(re) : [re.exec(input)];
  for (const match of found) {
    if (!match) break;
    if (matches.length === 500) throw new Error("Over 500 matches. Narrow the expression.");
    const position = match.index ?? 0;
    matches.push({position, value:match[0], groups:match.slice(1, 11).map(v => v?.slice(0,200) ?? "")});
    output += input.slice(last, position) + replacement;
    last = position + match[0].length;
  }
  return {matches, output:output + input.slice(last)};
}
