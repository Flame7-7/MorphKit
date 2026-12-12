"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { MAX_SOURCE, parseTree, type RegexReport } from "@/lib/studio-text";
import type { Project } from "./text-studio";

function TreeNode({label,value,level=0}:{label:string;value:unknown;level?:number}):ReactNode {
  if (value===null || typeof value!=="object") return <div><b>{label}</b> {JSON.stringify(value)}</div>;
  const entries = Object.entries(value);
  return <details open={level<2}>
    <summary>{label} <small>{Array.isArray(value) ? "["+entries.length+"]" : "{"+entries.length+"}"}</small></summary>
    <div>{entries.map(([k,child])=><TreeNode key={k} value={child} label={k} level={level+1}/>)}</div>
  </details>;
}

function JsonTree({source, change, save}:Project) {
  const data = useMemo(()=>{
    try { return parseTree(source); }
    catch (e) { return {error:e instanceof Error ? e.message : "Enter valid JSON."}; }
  },[source]);
  if (!source) return <button type="button" onClick={()=>change('{"project":"MorphKit","tools":["Crop","Trim"],"local":true}')}>Try sample JSON</button>;
  if ("error" in data) return <p role="alert">{data.error}</p>;
  const formatted = JSON.stringify(data.value,null,2);
  return <>
    <div className="tb-row">
      <button type="button" disabled={formatted.length>MAX_SOURCE} onClick={()=>change(formatted)}>Format</button>
      <button type="button" onClick={()=>change(JSON.stringify(data.value))}>Minify</button>
      <button type="button" onClick={()=>save("tree.json",source,"application/json")}>Export JSON</button>
      <small>{data.size} nodes</small>
    </div>
    <div className="tb-pane tb-tree tb-code" aria-label="JSON tree">
      <TreeNode value={data.value} label="$" />
    </div>
  </>;
}

function Compare({source,settings,save}:Project) {
  const next = settings.revised || "";
  const [lines,setLines] = useState<string[]>([]);
  const [error,warn] = useState("");
  const [changes,toggle] = useState(false);
  useEffect(()=>{
    let active = true;
    const timer = setTimeout(()=>{
      void import("@/lib/extended-text").then(({run}) =>
        run({tool:"textDiff",options:{}},{kind:"textPair",first:source,second:next})).then(output=>{
        if (!active || output.kind!=="text") return;
        warn(""); setLines(output.text ? output.text.split("\n") : []);
      }).catch((e:unknown)=>{if (active) warn(e instanceof Error ? e.message : "Could not compare.");});
    },150);
    return ()=>{active=false;clearTimeout(timer);};
  },[source,next]);
  const added = lines.filter(line=>line.startsWith("+")).length;
  const removed = lines.filter(line=>line.startsWith("-")).length;
  return error ? <p role="alert">{error}</p> : <>
    <div className="tb-row">
      <small role="status">{added} added · {removed} removed</small>
      <label><input type="checkbox" checked={changes} onChange={e=>toggle(e.target.checked)} />Changes only</label>
      <button type="button" disabled={!lines.length} onClick={()=>save("comparison.txt",lines.join("\n"))}>Export comparison</button>
    </div>
    <div className="tb-pane tb-diff">
      {lines.map((line,i)=>changes && line.startsWith(" ") ? null :
        <pre key={i} className={line.startsWith("+") ? "tb-add" : line.startsWith("-") ? "tb-remove" : ""}>{line}</pre>)}
    </div>
  </>;
}

function Regex({source,settings,configure,save}:Project) {
  const {pattern="\\b\\d+\\b", flags="g", replacement=""} = settings;
  const [report,set] = useState<RegexReport>();
  const [error,warn] = useState("");
  useEffect(()=>{
    set(undefined); warn("");
    if (!pattern || !source) return;
    if (source.length>40000) { warn("Use up to 40,000 characters for a regular expression."); return; }
    let worker:Worker|undefined, stop:ReturnType<typeof setTimeout>|undefined;
    const run = setTimeout(()=>{
      function close() { clearTimeout(stop); worker?.terminate(); }
      try {
        worker = new Worker(new URL("../lib/studio-regex.worker.ts",import.meta.url));
        stop = setTimeout(()=>{close();warn("Time limit reached. Try a simpler pattern.");},1500);
        worker.onmessage = ({data}:MessageEvent<RegexReport>)=>{
          close();
          if (data.error) warn(data.error); else set(data);
        };
        worker.onerror = ()=>{close();warn("Expression worker unavailable.");};
        worker.postMessage({pattern,input:source,flags,replacement});
      } catch { close();warn("Expression worker unavailable."); }
    },250);
    return ()=>{ clearTimeout(run); clearTimeout(stop); worker?.terminate(); };
  },[source,flags,pattern,replacement]);
  return <div className="tb-stack">
    <div className="tb-row">
      <label>Pattern<input className="tb-code" maxLength={512} value={pattern} onChange={e=>configure({pattern:e.target.value})} /></label>
      <label>Flags<input size={6} maxLength={8} value={flags} onChange={e=>configure({flags:e.target.value})} /></label>
      <label>Literal replacement<input maxLength={256} value={replacement} onChange={e=>configure({replacement:e.target.value})} /></label>
    </div>
    {error && <p role="alert">{error}</p>}
    {report && <div className="tb-split">
      <div className="tb-field"><span role="status">{report.matches.length} matches</span>
        <ol className="tb-pane">{report.matches.map((entry,i)=><li key={i}>
          <code>{entry.position} · {JSON.stringify(entry.value)}</code>
          {entry.groups.length>0 && <small> Groups {entry.groups.map(s=>JSON.stringify(s)).join(", ")}</small>}
        </li>)}</ol>
      </div>
      <div className="tb-field">Replacement preview
        <pre className="tb-pane">{report.output}</pre>
        <button type="button" onClick={()=>save("replaced.txt",report.output)}>Export replacements</button>
      </div>
    </div>}
  </div>;
}

export default function Developer(props:Project) {
  const {source,change,settings,configure} = props;
  const labels = ["JSON tree","Compare code","Regex playground"];
  const selected = labels.find(name=>name===settings.panel) ?? labels[0];
  return <section className="tb-stack" aria-label="Developer editor">
    <div className="tb-row">{labels.map(panel=><button key={panel} type="button" aria-pressed={selected===panel}
      onClick={()=>configure({panel})}>{panel}</button>)}</div>
    <div className={selected===labels[2]?"tb-stack":"tb-split"}>
      <label className="tb-field">{selected===labels[0]?"JSON source":selected===labels[1]?"Original code":"Test string"}
        <textarea rows={selected===labels[2]?5:12} spellCheck={false} className="tb-code" maxLength={MAX_SOURCE}
          value={source} onChange={e=>change(e.target.value)} />
      </label>
      {selected===labels[0] && <div className="tb-field"><JsonTree {...props}/></div>}
      {selected===labels[1] && <label className="tb-field">Revised code
        <textarea rows={12} spellCheck={false} className="tb-code" maxLength={MAX_SOURCE}
          value={settings.revised || ""} onChange={e=>configure({revised:e.target.value})} />
      </label>}
    </div>
    {selected===labels[1] && <Compare {...props} />}
    {selected===labels[2] && <Regex {...props} />}
  </section>;
}
