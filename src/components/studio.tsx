"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { MAX_BYTES, MAX_FILES } from "@/lib/workflow";
import { filesKind } from "./sentence-model";
import { StudioOutput } from "./studio-output";
import { type StudioStart } from "./studio-link";
import "./studio.css";

const Visual = lazy(()=>import("./visual-studio"));
const Media = lazy(()=>import("./media-studio"));
const TextDesk = lazy(()=>import("./text-studio"));
const Workflow = lazy(()=>import("./workflow-studio"));
const Device = lazy(()=>import("./studio-device"));

const desks = {
  workflow:["Workflows","Build, preview and save a recipe","M3 4h7v6H3zM14 14h7v6h-7zM6 10v7h8"],
  batch:["Batch","Run a workflow on each file in a folder","M3 6h7l2 2h9v12H3zM5 3h6l2 2h6"],
  photo:["Photo","Crop, draw and replace backgrounds","M3 4h18v16H3zM4 17l6-7 5 5 2-2 4 4M16 8h1"],
  pdf:["PDF","Fill, sign, add images and compare pages","M5 2h9l5 5v15H5zM14 2v6h5M8 16l3-3 2 3 3-2"],
  media:["Media","Cut clips, edit audio and add subtitles","M2 10v4m4-8v12m4-16v20m4-15v10m4-12v14m4-9v4"],
  documents:["Documents","Write Markdown, recognize text and export","M5 2h14v20H5zM9 7h6m-6 5h6m-6 5h3"],
  developer:["Developer","Inspect JSON, compare code and test expressions","M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18"],
  design:["Design","Build gradients, check contrast and edit SVG","M12 2C9 7 4 11 4 15a8 8 0 0 0 16 0c0-4-5-8-8-13zM4 15h16"],
  data:["Data","Edit tables, find duplicates and chart values","M3 4h18v16H3zM3 10h18M9 10v10m6-10v10"],
  device:["Preferences","Customize home, install MorphKit and manage offline storage","M3 6h6m4 0h8M3 18h12m4 0h2M3 12h2m4 0h12M9 4h4v4H9zM5 10h4v4H5zM15 16h4v4h-4z"]
} as const;
type Mode=keyof typeof desks;
const modes=Object.keys(desks) as Mode[];
const textTypes=".txt,.csv,.tsv,.md,.json,.svg,.xml,.html,.js,.ts,.css,.py,.yml,.yaml,.log";
const accepted:Partial<Record<Mode,string>>={photo:"image/png,image/jpeg,image/webp,image/avif",pdf:"application/pdf",media:"audio/*,video/*"};
function fileMode(files:File[]):Mode {
  const kind=filesKind(files);
  if(kind==="images")return "photo";
  if(kind==="pdfs")return "pdf";
  if(kind==="audio"||kind==="video")return "media";
  if(files.length===1&&/\.(csv|tsv)$/i.test(files[0].name))return "data";
  if(files.length===1&&/\.svg$/i.test(files[0].name))return "design";
  if(files.length===1&&/\.(md|txt)$/i.test(files[0].name))return "documents";
  if(files.length===1&&/\.(json|xml|js|ts|html|py)$/i.test(files[0].name))return "developer";
  return "batch";
}
export default function Studio({start,close}:{start:StudioStart;close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [mode,setMode]=useState<Mode>(()=>modes.find(m=>m===start.mode)??(start.files?.length?fileMode(start.files):"workflow"));
  const [full,setFull]=useState(false);
  const [files,setFiles]=useState<File[]>([]);
  const [version,setVersion]=useState(0);
  const [initialText,setInitialText]=useState(start.text??"");
  const [exports,setExports]=useState<File[]>([]);
  const [error,setError]=useState("");
  const folder=useRef<HTMLInputElement>(null);
  const request=useRef(0);
  const workflow=mode==="workflow"||mode==="batch";
  const isText=!workflow && !accepted[mode] && mode!=="device";

  async function load(added:File[],target:Mode=mode) {
    const serial=++request.current;
    const multiple=target==="batch";
    const asText=target!=="workflow"&&!multiple&&!accepted[target];
    setError("");
    try{
      if(added.length>(multiple?250:MAX_FILES)||added.reduce((s,f)=>s+f.size,0)>(multiple?300*1024*1024:MAX_BYTES))
        throw Error(multiple?"Select up to 250 files and 300 MiB per batch.":"Select up to 24 files and 60 MiB at a time.");
      if(added.length&&asText) {
        if(added.length>1||added[0].size>800000)throw Error("Choose one UTF-8 file with up to 200,000 characters.");
        const text=new TextDecoder("utf-8",{fatal:true}).decode(await added[0].arrayBuffer());
        if(serial!==request.current)return;
        if(text.includes("\0")||text.length>200000)throw Error("Use a UTF-8 text file with up to 200,000 characters.");
        setInitialText(text);
      }
      if(added.length&&target==="pdf" && filesKind(added)!=="pdfs")throw Error("Choose PDF files.");
      if(added.length&&target==="photo" && filesKind(added)!=="images")throw Error("Choose photos.");
      if(!added.length&&asText)setInitialText("");
      setFiles(added);setVersion(v=>v+1);setExports([]);
    } catch(e){setError(e instanceof Error?e.message:"Could not open files.");}
  }
  useEffect(()=>{
    const node=dialog.current!;
    node.showModal();
    if(start.files?.length)void load(start.files);
    return ()=>{node.close();request.current++;};
  },[]);
  useEffect(()=>{if(folder.current)folder.current.webkitdirectory=true;},[mode]);
  function change(next:Mode){
    if(next===mode)return;
    request.current++;
    setMode(next);setError("");setExports([]);
    if(!["workflow","batch","device"].includes(next)&&files.length && fileMode(files)!==next) {
      setFiles([]);setInitialText("");
    }
    if(next==="workflow"&&files.length>MAX_FILES)setFiles([]);
    dialog.current?.scrollTo(0,0);
  }
  return <dialog ref={dialog} className="studio-shell" data-full={full} aria-label="MorphKit Studio"
    onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>e.stopPropagation()}
    onDragOver={e=>{e.preventDefault();e.stopPropagation();}} onDrop={e=>{
      e.preventDefault();e.stopPropagation();
      if(mode!=="device"&&e.dataTransfer.files.length)void load([...e.dataTransfer.files]);
    }}>
    <header className="studio-top"><strong>MorphKit <span>Studio</span></strong>
      <button onClick={()=>setFull(!full)} aria-pressed={full}>{full?"Restore size":"Full screen"}</button>
      <button aria-label="Close studio" className="studio-close" onClick={close}>×</button>
    </header>
    <div className="desk-layout">
      <nav aria-label="Studios">{modes.map(key=><button key={key} aria-pressed={mode===key} onClick={()=>change(key)}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={desks[key][2]}/></svg>
        {desks[key][0]}</button>)}
      </nav>
      <div className="desk-main" key={mode}>
        <header className="desk-title">
          <div><h2>{desks[mode][0]}</h2><small>{desks[mode][1]}</small></div>
          <select aria-label="Choose studio" value={mode} onChange={e=>change(e.target.value as Mode)}>
            {modes.map(key=><option key={key} value={key}>{desks[key][0]}</option>)}
          </select>
        </header>
        {mode!=="device"&&<div className="desk-row desk-intake">
          <label className="desk-pick">{isText?"Open text file":"Choose files"}
            <input type="file" className="sr-only" aria-label="Studio files" multiple={!isText} accept={isText?textTypes:accepted[mode]} onChange={e=>{
              if(e.target.files?.length)void load([...e.target.files]);e.target.value="";
            }}/></label>
          {mode==="batch"&& <label className="desk-pick">Choose folder<input ref={folder} type="file" multiple className="sr-only" aria-label="Studio folder"
            onChange={e=>{if(e.target.files?.length)void load([...e.target.files]);e.target.value="";}}/></label>}
          <small>{files.length>1?files.length+" files":files[0]?.name??(isText?"or type below":"or drop files here")}</small>
          {files.length>0&&<button className="quiet" onClick={()=>void load([])}>Remove files</button>}
        </div>}
        {error&&<p role="alert">{error}</p>}
        <Suspense fallback={<p role="status">Opening {desks[mode][0]}…</p>}>
          {mode==="device"?<Device/>:mode==="workflow"||mode==="batch"?
            <Workflow initial={start.plan} text={initialText} files={files} fileVersion={version} batch={mode==="batch"}/>:
            mode==="media"?<Media files={files} onResult={setExports}/>:
            mode==="photo"||mode==="pdf"?<Visual files={files} mode={mode} onResult={setExports}/>:
            <TextDesk key={version} mode={mode} initialText={initialText} onResult={setExports}/>}
        </Suspense>
        <StudioOutput files={exports}/>
      </div>
    </div>
  </dialog>;
}
