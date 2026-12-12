"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { bound, loadRaster, markChanges, type Point } from "@/lib/visual-edit";
import { exportPdf, readEntries, type Entry, type Overlay } from "@/lib/visual-pdf";

type View = ReturnType<PDFPageProxy["getViewport"]>;
type Stamp = { label: string; source: string; aspect: number };
type Props = {file: File; others: File[]; onResult: (files: File[]) => void};

function useDocument(file?: File) {
  const [state,setState] = useState<{ file: File; pdf?: PDFDocumentProxy; error?: string }>();
  useEffect(() => {
    if (!file) return;
    let closed = false;
    let task: ReturnType<typeof import("pdfjs-dist").getDocument> | undefined;
    void (async () => {
      const url = new URL("/runtime/pdf/pdf.min.mjs", location.href).href;
      const lib = await import(/* webpackIgnore: true */ url) as typeof import("pdfjs-dist");
      lib.GlobalWorkerOptions.workerSrc = "/runtime/pdf/pdf.worker.min.mjs";
      const data = new Uint8Array(await file.arrayBuffer());
      if (closed) return;
      task = lib.getDocument({ data, isEvalSupported:false, standardFontDataUrl:"/runtime/pdf/standard_fonts/",
        cMapUrl:"/runtime/pdf/cmaps/", cMapPacked:true, wasmUrl:"/runtime/pdf/wasm/" });
      const pdf = await task.promise;
      if (!closed) setState({file,pdf});
    })().catch(() => { if (!closed) setState({file,error:"Cannot open this PDF. Choose a valid, unlocked file."}); });
    return () => { closed = true; void task?.destroy(); };
  },[file]);
  return state?.file === file ? state : undefined;
}

function Signature({apply}: {apply: (stamp: Stamp) => void}) {
  const pad = useRef<HTMLCanvasElement>(null);
  const last = useRef<Point | null>(null);
  const [dirty,setDirty] = useState(false);
  const [name,setName] = useState("");
  function touch(event: PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary || event.button !== 0 && event.type === "pointerdown") return;
    const node = event.currentTarget;
    const box = node.getBoundingClientRect();
    const point = {x:(event.clientX-box.left)*node.width/box.width, y:(event.clientY-box.top)*node.height/box.height};
    if (event.type === "pointerdown") {
      node.setPointerCapture(event.pointerId); last.current = point; return;
    }
    if (!last.current) return;
    const ctx = node.getContext("2d")!;
    ctx.beginPath();
    ctx.lineCap = "round"; ctx.lineWidth = 5; ctx.strokeStyle = "#183968";
    ctx.moveTo(last.current.x,last.current.y); ctx.lineTo(point.x,point.y);
    ctx.stroke(); setDirty(true);
    last.current = event.type === "pointerup" ? null : point;
  }
  function clear() {
    const node = pad.current!;
    node.getContext("2d")!.clearRect(0,0,node.width,node.height); setDirty(false);
  }
  return <>
    <small>Draw a signature or type a name. This places a visible mark only. It does not certify the PDF.</small>
    <canvas ref={pad} width="820" height="210" aria-label="Draw signature" className="signature-pad" onPointerDown={touch}
      onPointerMove={touch} onPointerUp={touch} onPointerCancel={()=>{ last.current = null; }} />
    <div className="visual-row">
      <input type="text" aria-label="Signature name" placeholder="Your name" maxLength={80} value={name} onChange={e=>setName(e.target.value)} />
      <button type="button" disabled={!name.trim()} onClick={()=>{
        const ctx = pad.current!.getContext("2d")!;
        clear(); ctx.font = "italic 110px serif"; ctx.fillStyle = "#183968";
        ctx.textAlign = "center"; ctx.fillText(name.trim(),410,140,790); setDirty(true);
      }}>Write name</button>
      <button type="button" onClick={clear}>Clear pad</button>
      <button type="button" disabled={!dirty} onClick={()=>{
        const padImage = pad.current!;
        apply({source:padImage.toDataURL(),label:"Signature",aspect:padImage.width/padImage.height});
      }}>Use signature</button>
    </div>
  </>;
}

function FormFields({entries, change}: {entries:Entry[]; change:(entries:Entry[])=>void}) {
  return <div className="visual-fields">{entries.map((entry,i)=>{
    function update(value:string) {
      change(entries.map((field,j)=>j===i?{...field,value}:field));
    }
    return <label key={entry.name}>{entry.name}
      {entry.type === "check" ? <input type="checkbox" checked={!!entry.value} onChange={e=>update(e.target.checked?"yes":"")} /> :
        entry.type === "choice" ? <select value={entry.value} onChange={e=>update(e.target.value)}>
          <option value="">Choose…</option>
          {entry.choices.map((v,j)=><option key={j} value={v}>{v}</option>)}
        </select> : entry.multiline ? <textarea value={entry.value} maxLength={entry.limit} onChange={e=>update(e.target.value)} /> :
          <input type="text" value={entry.value} maxLength={entry.limit} onChange={e=>update(e.target.value)} />}
    </label>;
  })}</div>;
}

export default function VisualDocument({file,others,onResult}: Props) {
  const [tool,setTool] = useState<"Fill form"|"Signature"|"Insert image"|"Compare">("Fill form");
  const [page,setPage] = useState(1);
  const [view,setView] = useState<View>();
  const [stamp,setStamp] = useState<Stamp>();
  const [width,setWidth] = useState(24);
  const [line,setLine] = useState("");
  const [overlays,setOverlays] = useState<Overlay[]>([]);
  const [redo,setRedo] = useState<Overlay[]>([]);
  const [entries,setEntries] = useState<Entry[]>();
  const [formError,setFormError] = useState("");
  const [preview,setPreview] = useState<File>();
  const [work,setWork] = useState("");
  const [error,setError] = useState("");
  const [renderError,setRenderError] = useState("");
  const [comparison,setComparison] = useState("");
  const [other,setOther] = useState<File>();
  const input = useRef<HTMLCanvasElement>(null);
  const output = useRef<HTMLCanvasElement>(null);
  const delta = useRef<HTMLCanvasElement>(null);
  const mounted = useRef(true);
  const comparing = tool === "Compare";
  const compareFile = other ?? others[0];
  const left = useDocument(comparing ? file : preview ?? file);
  const right = useDocument(comparing ? compareFile : undefined);
  const pdf = left?.pdf;
  const otherPdf = right?.pdf;
  const total = Math.max(pdf?.numPages ?? 1,otherPdf?.numPages ?? 1);

  useEffect(()=>{
    mounted.current = true;
    void readEntries(file).then(fields=>{if (mounted.current) setEntries(fields);}).catch((err:unknown)=>{
      if (mounted.current) setFormError(err instanceof Error ? err.message : "Could not read form fields.");
    });
    return ()=>{mounted.current=false;};
  },[file]);

  useEffect(()=>{
    setView(undefined); setComparison(""); setRenderError("");
    if (!pdf || comparing && compareFile && !otherPdf) return;
    if (page>total) { setPage(total); return; }
    let closed = false;
    const jobs: ReturnType<PDFPageProxy["render"]>[] = [];
    void (async()=>{
      const getPage = async (doc?:PDFDocumentProxy) => doc && page<=doc.numPages ? doc.getPage(page) : undefined;
      const [a,b] = await Promise.all([getPage(pdf),getPage(otherPdf)]);
      if (closed) return;
      const views = [a,b].map(p=>p?.getViewport({scale:1}));
      const width = Math.max(...views.map(v=>v?.width ?? 0));
      const height = Math.max(...views.map(v=>v?.height ?? 0));
      const scale = 1500/Math.max(width,height);
      async function render(source:PDFPageProxy|undefined,node:HTMLCanvasElement|null) {
        if (!source || !node) return;
        node.width = Math.ceil(width*scale);
        node.height = Math.ceil(height*scale);
        const job = source.render({canvas:node,viewport:source.getViewport({scale}),background:"white"});
        jobs.push(job); await job.promise;
      }
      await Promise.all([render(a,input.current),render(b,output.current)]);
      if (closed) return;
      setView(views[0]);
      if (!comparing) return;
      if (!a || !b) {setComparison(!a ? "Page only in the second PDF." : "Page only in the first PDF.");return;}
      const canvas = delta.current!;
      canvas.width = input.current!.width; canvas.height = input.current!.height;
      const read = (node:HTMLCanvasElement) => node.getContext("2d")!.getImageData(0,0,canvas.width,canvas.height);
      const pixels = read(input.current!);
      const count = markChanges(pixels.data,read(output.current!).data);
      canvas.getContext("2d")!.putImageData(pixels,0,0);
      const sizeChanged = views[0]!.width!==views[1]!.width || views[0]!.height!==views[1]!.height;
      setComparison((sizeChanged ? "Page sizes differ. " : "")+(count ?
        count.toLocaleString()+" changed preview pixels marked in red." : "No visible pixel differences at preview size."));
    })().catch(()=>{ if (!closed) setRenderError("This page could not be rendered."); });
    return ()=>{closed=true;for(const job of jobs) job.cancel();};
  },[pdf,otherPdf,compareFile,comparing,page,total]);

  async function loadStamp(image:File) {
    setWork("Opening image…"); setError(""); setStamp(undefined);
    try {
      const source = await loadRaster(image);
      try {
        const node = document.createElement("canvas");
        const scale = Math.min(1,1600/Math.max(source.width,source.height));
        node.width = Math.max(1,Math.round(source.width*scale)); node.height = Math.max(1,Math.round(source.height*scale));
        node.getContext("2d")!.drawImage(source.image,0,0,node.width,node.height);
        setStamp({source:node.toDataURL(),aspect:node.width/node.height,label:image.name});
      } finally {source.release();}
    } catch (err) {setError(err instanceof Error ? err.message : "Could not read this image.");}
    finally {setWork("");}
  }

  function makeLabel() {
    const node = document.createElement("canvas");
    const ctx = node.getContext("2d")!;
    ctx.font = "80px sans-serif";
    const measured = Math.ceil(ctx.measureText(line.trim()).width) + 18;
    node.width = Math.min(3000,measured); node.height = 110;
    ctx.font = "80px sans-serif"; ctx.fillStyle = "#111";
    ctx.fillText(line.trim(),9,83,node.width-18);
    setStamp({source:node.toDataURL(),aspect:node.width/node.height,label:line.trim()});
  }

  function place(x:number,y:number) {
    if (!stamp || !view || work || comparing || overlays.length>=50) return;
    const w = Math.min(width/100,stamp.aspect*view.height/view.width);
    const h = w / stamp.aspect * view.width/view.height;
    const box = {x:bound(x-w/2,1-w),y:bound(y-h/2,1-h),width:w,height:h};
    const [pdfX,pdfY] = view.convertToPdfPoint(box.x*view.width,(box.y+h)*view.height);
    setOverlays([...overlays,{page,box,source:stamp.source,label:stamp.label,placement:{
      x:pdfX,y:pdfY,width:w*view.width/view.userUnit,height:h*view.height/view.userUnit,
    }}]);
    setRedo([]);
  }

  async function save(asPreview=false) {
    setWork("Preparing PDF…"); setError("");
    try {
      const result = await exportPdf(file,entries ?? [],asPreview ? [] : overlays);
      if (mounted.current) {
        if (asPreview) setPreview(result); else onResult([result]);
      }
    } catch (err) {setError(err instanceof Error ? err.message : "Could not save the PDF.");}
    finally {setWork("");}
  }

  const message = left?.error || right?.error || renderError || error;
  return <fieldset className="visual-desk" disabled={!!work}>
    <div className="visual-row">{(["Fill form","Signature","Insert image","Compare"] as const).map(name=>
      <button type="button" key={name} aria-pressed={name===tool} onClick={()=>{setTool(name);setStamp(undefined);setError("");}}>{name}</button>)}
    </div>
    {tool==="Fill form" && <>
      {formError ? <p role="alert">{formError}</p> : !entries ? <small>Checking for form fields…</small> :
        entries.length ? <><FormFields entries={entries} change={next=>{setEntries(next);setPreview(undefined);}} />
          <div className="visual-row">
            <button type="button" onClick={()=>void save(true)}>Preview form</button>
            <small>Export keeps these fields editable. Preview refreshes the page below.</small>
          </div></> : <small>No editable fields found. Place text directly on the form.</small>}
      <div className="visual-row">
        <input type="text" aria-label="Text to place on PDF" value={line} maxLength={70} placeholder="Type a line for a flat form"
          onChange={e=>{setLine(e.target.value);setStamp(undefined);}} />
        <button type="button" disabled={!line.trim()} onClick={makeLabel}>Use as printed text</button>
        <small>Printed text is placed as an image.</small>
      </div>
    </>}
    {tool==="Signature" && <Signature apply={setStamp} />}
    {tool==="Insert image" && <label>Choose a raster image <input type="file" aria-label="Insert PDF image" accept="image/png,image/jpeg,image/webp"
      onChange={e=>{const image=e.target.files?.[0];if(image) void loadStamp(image); e.target.value="";}} /></label>}
    {stamp && <div className="visual-row">
      <img width="82" className="visual-stamp" src={stamp.source} alt={stamp.label} />
      <label>Width {width}%<input type="range" min={3} max={100} value={width} onChange={e=>setWidth(e.target.valueAsNumber)} /></label>
      <button type="button" disabled={!view||overlays.length>=50} onClick={()=>place(.5,.5)}>Place in center</button>
      <small>{overlays.length>=50 ? "Limit of 50 placements reached." : "Tap the page to place at that point."}</small>
    </div>}
    {comparing && <>
      <small>Compare the original files one page at a time. Small color differences, metadata and off-page changes may be missed.</small>
      <div className="visual-row">
        <input type="file" aria-label="Compare with PDF" accept="application/pdf" onChange={e=>{
          const f=e.target.files?.[0]; if(f && f.size>60*1024**2){setError("Use a PDF up to 60 MiB.");return;}
          setOther(f);setPage(1);setError("");
        }} />
        {compareFile && <small>{compareFile.name}{otherPdf && " · "+otherPdf.numPages+" pages"}</small>}
      </div>
    </>}
    {message && <p role="alert">{message}</p>}
    <div className="visual-row">
      <button type="button" aria-label="Previous PDF page" disabled={page<=1} onClick={()=>setPage(page-1)}>Previous</button>
      <span>Page {page} of {total}</span>
      <button type="button" aria-label="Next PDF page" disabled={page>=total} onClick={()=>setPage(page+1)}>Next</button>
      {!comparing && <>
        <button type="button" disabled={!overlays.length} onClick={()=>{
          const item=overlays[overlays.length-1];setPage(item.page);setRedo([...redo,item]);setOverlays(overlays.slice(0,-1));
        }}>Undo placement</button>
        <button type="button" disabled={!redo.length} onClick={()=>{
          const item=redo[redo.length-1];setPage(item.page);setOverlays([...overlays,item]);setRedo(redo.slice(0,-1));
        }}>Redo placement</button>
      </>}
    </div>
    {comparing && <small role="status">{!compareFile?"Select another PDF for comparison.":comparison}</small>}
    <div className="visual-sheets" data-pair={comparing||undefined}>
      <figure hidden={!view}>
        {comparing && <figcaption>{file.name}</figcaption>}
        <div className="visual-page" data-place={!!stamp||undefined} onClick={e=>{
          const rect=e.currentTarget.getBoundingClientRect();place((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
        }}>
          <canvas ref={input} aria-label="PDF page preview" />
          {!comparing && overlays.filter(o=>o.page===page).map(({box,source,label},i)=>
            <img key={i} src={source} alt={label} style={{left:box.x*100+"%",top:box.y*100+"%",width:box.width*100+"%",height:box.height*100+"%"}} />)}
        </div>
      </figure>
      {comparing && <>
        <figure hidden={!comparison || page>(otherPdf?.numPages ?? 0)}><figcaption>{compareFile?.name}</figcaption>
          <canvas ref={output} aria-label="Second PDF page" /></figure>
        <figure hidden={!comparison || !view || page>(otherPdf?.numPages ?? 0)}><figcaption>Differences</figcaption>
          <canvas ref={delta} aria-label="PDF differences" /></figure>
      </>}
    </div>
    {!comparing && <div className="visual-row">
      <button type="button" className="primary" disabled={!pdf||!!formError||!entries||(!overlays.length&&!entries.some(e=>e.value!==e.original))}
        onClick={()=>void save()}>Export PDF</button>
      <small>{work || overlays.length+" placements · "+(entries?.filter(e=>e.value!==e.original).length ?? 0)+" fields changed"}</small>
    </div>}
  </fieldset>;
}
