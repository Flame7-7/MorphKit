"use client";

import { useMemo, useState } from "react";
import { duplicateRows, importSheet, MAX_CELLS, MAX_COLUMNS, MAX_ROWS, MAX_SOURCE, safeCsv, serializeSheet } from "@/lib/studio-text";
import type { Project } from "./text-studio";

const perPage = 10;

function Chart({rows,header}:{rows:string[][]; header:string[]}) {
  const [labels,x] = useState(0);
  const [values,y] = useState(header.findIndex((_,i)=>rows.some(row=>row[i]?.trim() && Number.isFinite(+row[i]))));
  const axis = labels<header.length?labels:0;
  const data = values>=0 && values<header.length?values:0;
  const items = rows.flatMap(row=>row[data]?.trim() && Number.isFinite(+row[data]) ?
    [{label:row[axis],num:Number(row[data])}] : []);
  const max = Math.max(0,...items.map(item=>item.num));
  const min = Math.min(0,...items.map(item=>item.num));
  const scale = Math.max(Math.abs(min),max) || 1;
  const pos = (n:number) => 100*(n/scale-min/scale)/((max/scale-min/scale)||1);
  return <section className="tb-pane tb-stack" aria-label="Chart">
    <div className="tb-row">
      {["Labels","Values"].map((title,k)=><label key={title}>{title}
        <select value={k?data:axis} onChange={e=>(k?y:x)(+e.target.value)}>
          {header.map((h,j)=><option key={j} value={j}>{h||"Column "+(j+1)}</option>)}
        </select>
      </label>)}
      <small>Numeric values on this page</small>
    </div>
    {items.length ? <ol className="tb-chart">
      {items.map(({label,num},i)=><li key={i}>
        <span>{label}</span>
        <div><i data-negative={num<0} style={{marginLeft:pos(Math.min(num,0))+"%",width:Math.abs(pos(num)-pos(0))+"%"}}/></div>
        <span>{num}</span>
      </li>)}
    </ol> : <p>Choose a numeric column to plot.</p>}
  </section>;
}

export default function Data({source,change,save}:Project) {
  const [composing,compose] = useState(!source);
  const [page,go] = useState(0);
  const [key,setKey] = useState(-1);
  const [message,warn] = useState("");
  const [chart,show] = useState(true);
  const [past,undo] = useState<string[]>([]);
  const [future,redo] = useState<string[]>([]);
  const result = useMemo(()=>{
    try { return {cells:importSheet(source)}; }
    catch (error) { return {error:error instanceof Error ? error.message : "Invalid table."}; }
  },[source]);
  function update(next:string) {
    if (next.length>MAX_SOURCE) { warn("Edit up to 200,000 characters."); return; }
    warn("");
    undo(list=>[...list.slice(-19),source]);
    redo([]);
    change(next);
  }

  if (composing || !result.cells) return <>
    <label className="tb-field">CSV, TSV or JSON array
      <textarea rows={10} className="tb-code" maxLength={MAX_SOURCE} value={source} spellCheck={false}
        onChange={e=>{change(e.target.value);undo([]);redo([]);}} placeholder={"Item,Units\nPears,12\nApples,21"} />
    </label>
    {source && result.error && <p role="alert">{result.error}</p>}
    <div className="tb-row">
      <button type="button" className="primary" disabled={!result.cells} onClick={()=>{compose(false);go(0);setKey(-1);}}>Open table</button>
      {!source && <>
        <button type="button" onClick={()=>{change("Label,Value\n,");compose(false);}}>Blank table</button>
        <button type="button" onClick={()=>{change("Item,Units,Price\nPears,12,17\nApples,21,12\nPlums,18,20\nPears,12,17");compose(false);}}>Try sample table</button>
      </>}
    </div>
    <small>Use column names in the first row. Edit up to 5,000 rows, 40 columns and 40,000 cells.</small>
  </>;
  const {cells} = result;
  const header = cells[0], count = cells.length-1;
  const group = key<header.length ? key : -1;
  const duplicates = duplicateRows(cells,group);
  const current = Math.min(page,Math.max(0,Math.ceil(count/perPage)-1));
  const start = current*perPage+1;
  const visible = cells.slice(start,start+perPage);
  function modify(next:string[][]) {
    update(serializeSheet(next));
  }
  function edit(i:number,j:number,value:string) {
    modify(cells.map((row,r)=>r===i ? row.map((cell,c)=>c===j?value:cell) : row));
  }
  const complete = header.every(value=>value.trim()) && new Set(header).size===header.length;
  return <section className="tb-stack" aria-label="Spreadsheet editor">
    <div className="tb-row">
      <button type="button" onClick={()=>compose(true)}>Edit source</button>
      <button type="button" disabled={!past.length} onClick={()=>{change(past.at(-1)!);undo(past.slice(0,-1));redo([...future,source]);}}>Undo</button>
      <button type="button" disabled={!future.length} onClick={()=>{change(future.at(-1)!);redo(future.slice(0,-1));undo([...past,source]);}}>Redo</button>
      <button type="button" disabled={count>=MAX_ROWS || (count+1)*header.length>MAX_CELLS}
        onClick={()=>{modify([...cells,header.map(()=>"")]);go(Math.floor(count/perPage));}}>Add row</button>
      <button type="button" disabled={header.length>=MAX_COLUMNS || (header.length+1)*count>MAX_CELLS}
        onClick={()=>modify(cells.map((row,i)=>[...row,i?"":"Column "+(row.length+1)]))}>Add column</button>
      <button type="button" aria-pressed={chart} onClick={()=>show(!chart)}>Chart</button>
    </div>
    {message && <p role="alert">{message}</p>}
    <div className="tb-cells" tabIndex={0}>
      <table><thead><tr><th>#</th>{header.map((name,j)=><th key={j}>
        <input aria-label={"Header "+(j+1)} value={name} onChange={e=>edit(0,j,e.target.value)} />
      </th>)}<th>Row</th></tr></thead>
      <tbody>{visible.map((row,k)=>{
        const index = start+k;
        return <tr key={index} data-duplicate={duplicates.has(index)}>
          <td>{index}{duplicates.has(index) && <span aria-label="Duplicate row"> •</span>}</td>
          {row.map((cell,j)=><td key={j}>
            <textarea rows={1} aria-label={"Row "+index+" column "+(j+1)} value={cell} onChange={e=>edit(index,j,e.target.value)} />
          </td>)}
          <td><button type="button" aria-label={"Remove row "+index} onClick={()=>modify(cells.filter((_,i)=>i!==index))}>Remove</button></td>
        </tr>;
      })}</tbody></table>
    </div>
    <div className="tb-row">
      {count>perPage && <>
        <button type="button" disabled={!current} onClick={()=>go(current-1)}>Previous rows</button>
        <small>{start}–{start+visible.length-1} of {count}</small>
        <button type="button" disabled={start+perPage>count} onClick={()=>go(current+1)}>Next rows</button>
      </>}
      <label>Match duplicates by<select value={group} onChange={e=>setKey(+e.target.value)}>
        <option value={-1}>Whole row</option>
        {header.map((name,i)=><option key={i} value={i}>{name || "Column "+(i+1)}</option>)}
      </select></label>
      <small role="status">{duplicates.size} duplicate{duplicates.size===1?"":"s"} in {count} rows</small>
      <button type="button" disabled={!duplicates.size} onClick={()=>modify(cells.filter((_,i)=>!duplicates.has(i)))}>Remove duplicates</button>
    </div>
    {chart && <Chart rows={visible} header={header}/>}
    <div className="tb-row">
      <button type="button" onClick={()=>save("table.csv",safeCsv(cells),"text/csv;charset=utf-8")}>Export CSV</button>
      <button type="button" disabled={!complete} onClick={()=>save("table.json",JSON.stringify(cells.slice(1).map(row=>
        Object.fromEntries(header.map((name,i)=>[name,row[i]]))),null,2),"application/json")}>Export JSON</button>
      <small>{complete ? "CSV protects formula-like cells. JSON values are strings." : "Use unique, nonempty column names for JSON export."}</small>
    </div>
  </section>;
}
