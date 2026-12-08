export function readDelimited(input: string, separator: string) {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let closed = false;
  const finish = () => { row.push(cell); cell = ""; closed = false; };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else cell += char;
    } else if (char === separator) finish();
    else if (char === "\n" || char === "\r") {
      finish(); rows.push(row); row = [];
      if (char === "\r" && text[i + 1] === "\n") i++;
    } else if (char === '"' && !cell && !closed) quoted = true;
    else {
      if (closed || char === '"') throw new Error("Invalid quoting in delimited text.");
      cell += char;
    }
  }
  if (quoted) throw new Error("A quoted field is missing a closing quote.");
  if (row.length || cell || closed) { finish(); rows.push(row); }
  return rows;
}

export function writeDelimited(rows: string[][], separator: string) {
  return rows.map((row) => row.map((value) => value.includes(separator) || /["\r\n]/.test(value) ?
    '"' + value.replaceAll('"', '""') + '"' : value).join(separator)).join("\n");
}
