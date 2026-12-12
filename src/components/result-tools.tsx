"use client";

import { useMemo, useState } from "react";
import { categories, toolDetails, toolIds, type ToolId } from "@/lib/tools";
import { MAX_TEXT } from "@/lib/workflow";
import { readDelimited, writeDelimited } from "@/lib/delimited";

const extensions: Partial<Record<ToolId,string>> = {
  csvToJson:"json", jsonFormat:"json", jsonSortKeys:"json", jsonMinify:"json", yamlToJson:"json",
  queryToJson:"json", xmlToJson:"json", jsonToCsv:"csv", tsvToCsv:"csv", markdownToCsv:"csv",
  csvToTsv:"tsv", jsonToYaml:"yaml", csvToMarkdown:"md", htmlToMarkdown:"md", jsonToXml:"xml",
  cssFormat:"css", cssMinify:"css", sqlFormat:"sql", xmlFormat:"xml", xmlMinify:"xml",
};
const textTools = categories.map(category => ({
  category, ids: toolIds.filter(id => {
    const tool = toolDetails(id);
    return tool.category === category && tool.input === "text";
  }).sort((a,b) => toolDetails(a).title.localeCompare(toolDetails(b).title)),
})).filter(group => group.ids.length);

function save(text: string, extension: string) {
  const url = URL.createObjectURL(new Blob([text], {type:"text/plain;charset=utf-8"}));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "morphkit-result." + extension;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url),5000);
}

function table(value: string, extension: string) {
  if (value.length > MAX_TEXT) return;
  try {
    if (extension === "csv" || extension === "tsv") {
      const [header,...rows] = readDelimited(value,extension === "csv" ? "," : "\t");
      if (header?.length && header.length <= 100 && rows.length && rows.every(row => row.length === header.length)) return {header,rows};
    }
    if (extension !== "json" || !value.trimStart().startsWith("[")) return;
    const items: unknown = JSON.parse(value);
    if (!Array.isArray(items) || !items.length || !items.every((item): item is Record<string,unknown> =>
      item && typeof item === "object" && !Array.isArray(item))) return;
    const header = [...new Set(items.flatMap(item => Object.keys(item)))];
    if (header.length === 0 || header.length > 100 || header.length * items.length > 250000) return;
    const rows = items.map(item => header.map(key => {
      if (!Object.hasOwn(item,key)) return "";
      const cell = item[key];
      return typeof cell === "string" ? cell : JSON.stringify(cell);
    }));
    return { header,rows };
  } catch { return; }
}

function TablePreview({header,rows}: {header:string[];rows:string[][]}) {
  const [query, search] = useState("");
  const [sort,setSort] = useState<{col:number;dir:number}>();
  const [page,go] = useState(0);
  const visible = useMemo(() => {
    const needle = query.toLowerCase().trim();
    const matches = rows.filter(row => !needle || row.some(cell => cell.toLowerCase().includes(needle)));
    if (!sort) return matches;
    const compare = new Intl.Collator(undefined,{numeric:true}).compare;
    return matches.sort((a,b) => {
      const x = a[sort.col], y = b[sort.col];
      return sort.dir * (x.trim() && y.trim() && Number.isFinite(+x) && Number.isFinite(+y) ? +x - +y : compare(x,y));
    });
  },[rows,query,sort]);
  const start = page * 12;
  return <section className="data-preview" aria-label="Table preview">
    <div className="studio-actions">
      <input type="search" aria-label="Filter rows" placeholder="Filter rows" value={query} onChange={e => {search(e.target.value);go(0);}} />
      <small role="status">{visible.length} of {rows.length} rows</small>
      <button type="button" disabled={!visible.length} onClick={() => {
        // Neutralize spreadsheet formulas when exporting a new table from arbitrary text.
        const cells = [header,...visible].map(row => row.map(s => /^\s*[=+@-]/.test(s) && !/^-?\d+(?:\.\d+)?$/.test(s) ? "'" + s : s));
        save(writeDelimited(cells,","),"csv");
      }}>Save view as CSV</button>
    </div>
    <div className="table-scroll" tabIndex={0}><table>
      <thead><tr>{header.map((name,col) => <th key={col} aria-sort={sort?.col === col ? sort.dir === 1 ? "ascending" : "descending" : "none"}>
        <button type="button" onClick={() => {setSort({col,dir:sort?.col === col ? -sort.dir : 1});go(0);}}>
          {name || "Column " + (col+1)} {sort?.col === col ? sort.dir === 1 ? "↑" : "↓" : "↕"}
        </button></th>)}</tr></thead>
      <tbody>{visible.slice(start,start+12).map((row,i) => <tr key={i}>{row.map((cell,j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
    </table></div>
    {visible.length > 12 && <div className="studio-actions">
      <button type="button" disabled={!page} onClick={() => go(page-1)}>Previous rows</button>
      <small>{start+1}–{Math.min(start+12,visible.length)}</small>
      <button type="button" disabled={start+12 >= visible.length} onClick={() => go(page+1)}>Next rows</button>
    </div>}
  </section>;
}

function Palette({ colors }: {colors:string[]}) {
  const [status,setStatus] = useState("");
  return <div>
    <div className="palette-swatches">{colors.map((color,i) =>
      <button key={i} type="button" aria-label={"Copy " + color} onClick={async () => {
        try { await navigator.clipboard.writeText(color); setStatus("Copied " + color); }
        catch { setStatus("Clipboard unavailable"); }
      }}><span style={{backgroundColor:color}} />{color}</button>)}</div>
    <div className="studio-actions">
      <button type="button" onClick={() => save(":root {\n" + colors.map((c,i) => "  --color-" + (i+1) + ": " + c + ";").join("\n") + "\n}\n","css")}>Save CSS palette</button>
      <small role="status">{status}</small>
    </div>
  </div>;
}

export default function ResultTools({ value, tool, next }: {value:string;tool:ToolId;next:(id:ToolId) => void}) {
  const [expanded,setExpanded] = useState(false);
  const ext = extensions[tool] ?? (/ToJson$/.test(tool) ? "json" : "txt");
  const data = useMemo(() => table(value,ext),[value,ext]);
  const colors = tool.startsWith("color") || tool === "generatePalette" || tool === "imageDominantColor"
    ? value.match(/#[\da-f]{6}\b/gi)?.slice(0,24) : undefined;
  return <div className="result-tools">
    {tool === "colorGradient" && /^linear-gradient\(\d+deg, #[a-f0-9]{6}, #[a-f0-9]{6}\)$/i.test(value) &&
      <div role="img" aria-label="Gradient preview" style={{backgroundImage:value,height:84,borderRadius:10}} />}
    {colors?.length && <Palette colors={colors} />}
    {data && <TablePreview {...data} />}
    <div className="studio-actions">
      <button type="button" onClick={() => save(value,ext)}>Save .{ext}</button>
      {value.length <= MAX_TEXT && <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>Use text in another tool</button>}
      {expanded && <select aria-label="Next text tool" value="" onChange={e => {
        const id = toolIds.find(id => id === e.target.value);
        if (id) next(id);
      }}>
        <option value="" disabled>Choose a tool…</option>
        {textTools.map(({category,ids}) => <optgroup label={category} key={category}>
          {ids.map(id => <option key={id} value={id}>{toolDetails(id).title}</option>)}
        </optgroup>)}
      </select>}
    </div>
  </div>;
}
