"use client";

import { lazy, Suspense, useEffect, useRef, useState, type PointerEvent } from "react";
import { fileStem } from "@/lib/image-tools";
import { bound, compose, cropBox, loadRaster, renderPhoto, type Box, type Edit, type ImageSource, type Point } from "@/lib/visual-edit";
import "./visual-studio.css";

const PdfDesk = lazy(() => import("./visual-document"));
type Studio = { files: File[]; mode: "pdf" | "photo"; onResult: (out: File[]) => void };

function useRaster(file?: File) {
  const [loaded,setLoaded] = useState<{ file: File; image?: ImageSource; error?: string }>();
  useEffect(() => {
    if (!file) return;
    let active = true;
    let image: ImageSource | undefined;
    void loadRaster(file).then(value => {
      if (!active) { value.release(); return; }
      image = value;
      setLoaded({file,image});
    }).catch((err: unknown) => {
      if (active) setLoaded({file,error: err instanceof Error ? err.message : "Could not read that image."});
    });
    return () => { active = false; image?.release(); };
  },[file]);
  return file && loaded?.file === file ? loaded : undefined;
}

function PhotoDesk({file,onResult}: Pick<Studio,"onResult"> & { file: File }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tool,setTool] = useState<"Crop"|"Pen"|"Text"|"Background">("Crop");
  const [cutout,setCutout] = useState<File>();
  const [swap,setSwap] = useState(false);
  const [back,setBack] = useState<"None"|"Color"|"Photo">("None");
  const [fill,setFill] = useState("#e7e5e1");
  const [scenery,setScenery] = useState<File>();
  const [color,setColor] = useState("#d14925");
  const [thickness,setThickness] = useState(4);
  const [font,setFont] = useState(36);
  const [text,setText] = useState("");
  const [edits,setEdits] = useState<Edit[]>([]);
  const [redo,setRedo] = useState<Edit[]>([]);
  const [temp,setTemp] = useState<Edit>();
  const anchor = useRef<Point | undefined>(undefined);
  const [work,setWork] = useState("");
  const [error,setError] = useState("");
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; },[]);
  const original = useRaster(file);
  const masked = useRaster(cutout);
  const photo = useRaster(scenery);
  const replacement = back === "Color" ? fill : back === "Photo" ? photo?.image : undefined;
  const base = swap ? masked : original;
  const {width = 1,height = 1} = original?.image ?? {};
  const crop = (temp?.kind === "crop" ? temp.box : [...edits].reverse().find(edit=>edit.kind === "crop")?.box)
    ?? {x:0,y:0,width,height};
  const invalid = error || base?.error || (back === "Photo" && photo?.error);
  const ready = base?.image && (back !== "Photo" || photo?.image);

  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx || !base?.image) return;
    const scale = Math.min(1,1800 / Math.max(width,height));
    node.width = Math.max(1, Math.round(width * scale));
    node.height = Math.max(1, Math.round(height * scale));
    ctx.scale(node.width/width,node.height/height);
    compose(ctx,base.image,replacement,temp ? [...edits,temp] : edits);
    ctx.fillStyle = "#13151b99";
    const {x,y,width:w,height:h} = crop;
    ctx.fillRect(0,0,width,y);
    ctx.fillRect(0,y+h,width,height-y-h);
    ctx.fillRect(0,y,x,h);
    ctx.fillRect(x+w,y,width-x-w,h);
    if (tool === "Crop") {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2/scale;
      ctx.strokeRect(x,y,w,h);
      ctx.lineWidth = 1/scale;
      ctx.strokeStyle = "#20212488";
      ctx.setLineDash([8/scale,8/scale]);
      ctx.strokeRect(x,y,w,h);
    }
  },[base,replacement,width,height,edits,temp,tool,crop.x,crop.y,crop.width,crop.height]);

  function add(edit: Edit) {
    setEdits([...edits,edit]); setRedo([]);
  }

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {x:bound((e.clientX - rect.left) / rect.width * width,width),
      y:bound((e.clientY - rect.top) / rect.height * height,height)};
  }

  function begin(e: PointerEvent<HTMLCanvasElement>) {
    if (e.button !== 0 || !e.isPrimary || work || !ready || tool === "Background") return;
    const at = point(e);
    if (tool === "Text") {
      if (text.trim()) add({kind:"note",at,text,size:font,color});
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    anchor.current = at;
    if (tool === "Pen") setTemp({kind:"ink",path:[at],size:thickness,color});
  }

  function move(e: PointerEvent<HTMLCanvasElement>,done = false) {
    if (!anchor.current || !e.isPrimary) return;
    const to = point(e);
    const edit: Edit = temp?.kind === "ink" ? {...temp,path:[...temp.path,to]} :
      {kind:"crop",box:cropBox(anchor.current,to,width,height)};
    if (done) {
      if (edit.kind !== "crop" || edit.box.width > 1 && edit.box.height > 1) add(edit);
      anchor.current = undefined;
      setTemp(undefined);
    } else setTemp(edit);
  }

  function adjust(key: keyof Box,n: number) {
    const box = {...crop,[key]:Math.round(n)};
    box.x = bound(box.x,width-1); box.y = bound(box.y,height-1);
    box.width = Math.max(1,bound(box.width,width-box.x));
    box.height = Math.max(1,bound(box.height,height-box.y));
    add({kind:"crop",box});
  }

  async function run(action: "mask" | "save") {
    if (!base?.image) return;
    setError(""); setWork(action === "mask" ? "Finding the subject on this device…" : "Preparing PNG…");
    try {
      if (action === "mask") {
        const result = await (await import("@/lib/vision-tools")).removeBackground(file);
        if (active.current) { setCutout(result); setSwap(true); }
      } else {
        const blob = await renderPhoto(base.image,replacement,edits,crop);
        if (active.current) onResult([new File([blob],fileStem(file.name) + "-studio.png",{type:"image/png"})]);
      }
    } catch (err) { setError(err instanceof Error ? err.message : "Could not edit this photo."); }
    finally { setWork(""); }
  }

  return <fieldset className="visual-desk" disabled={!!work}>
    <div className="visual-row">{(["Crop","Pen","Text","Background"] as const).map(name =>
      <button key={name} type="button" aria-pressed={tool===name} onClick={()=>setTool(name)}>{name}</button>)}
      <button type="button" disabled={!edits.length} onClick={()=>{
        setRedo([...redo,edits[edits.length-1]]); setEdits(edits.slice(0,-1));
      }}>Undo</button>
      <button type="button" disabled={!redo.length} onClick={()=>{
        setEdits([...edits,redo[redo.length-1]]); setRedo(redo.slice(0,-1));
      }}>Redo</button>
    </div>
    {tool === "Crop" && <>
      <small>Drag a rectangle on the original or enter pixel coordinates. Only the bright area will be saved.</small>
      <div className="visual-row">
        {(["x","y","width","height"] as const).map(key=>
          <label key={key} className="visual-num">{({x:"Left",y:"Top",width:"Width",height:"Height"})[key]}
            <input type="number" value={crop[key]} min={key==="x"||key==="y"?0:1}
              max={({x:width-1,y:height-1,width:width-crop.x,height:height-crop.y})[key]}
              onFocus={e=>e.target.select()} onChange={e=>{if(e.target.value)adjust(key,e.target.valueAsNumber);}} />
          </label>)}
        <button type="button" onClick={()=>add({kind:"crop",box:{x:0,y:0,width,height}})}>Full image</button>
      </div>
    </>}
    {(tool === "Pen" || tool === "Text") && <div className="visual-row">
      <input aria-label="Ink color" type="color" value={color} onChange={e=>setColor(e.target.value)} />
      {tool === "Pen" ? <label>Stroke {thickness} px
        <input type="range" min="1" max="120" value={thickness} onChange={e=>setThickness(e.target.valueAsNumber)} /></label>
        : <><input type="text" aria-label="Photo text" maxLength={200} placeholder="Type, then tap the image" value={text} onChange={e=>setText(e.target.value)} />
          <label>Type {font} px<input type="range" min="6" max="360" value={font} onChange={e=>setFont(e.target.valueAsNumber)} /></label>
          <button type="button" disabled={!text.trim()} onClick={()=>add({kind:"note",at:{x:crop.x+4,y:crop.y+4},text,color,size:font})}>Place top left</button></>}
    </div>}
    {tool === "Background" && <>
      <small>Cut out a portrait first, or use existing transparency. A background photo fills the canvas from the center.</small>
      <div className="visual-row">
        <button type="button" disabled={!original?.image} onClick={()=>cutout ? setSwap(!swap) : void run("mask")}>
          {swap ? "Restore original" : cutout ? "Use cutout" : "Cut out subject"}</button>
        {(["None","Color","Photo"] as const).map(name=><button key={name} type="button" aria-pressed={back===name} onClick={()=>setBack(name)}>{name}</button>)}
        {back === "Color" && <input type="color" aria-label="Background color" value={fill} onChange={e=>setFill(e.target.value)} />}
        {back === "Photo" && <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Background image"
          onChange={e=>setScenery(e.target.files?.[0])} />}
      </div>
    </>}
    {invalid && <p role="alert">{invalid}</p>}
    <canvas className="visual-art" hidden={!base?.image} ref={canvas} aria-label="Photo canvas"
      style={{touchAction:tool === "Background" ? "auto" : "none"}}
      onPointerDown={begin} onPointerMove={e=>move(e)} onPointerUp={e=>move(e,true)}
      onPointerCancel={()=>{anchor.current = undefined; setTemp(undefined);}} />
    <div className="visual-row">
      <button type="button" className="primary" disabled={!ready} onClick={()=>void run("save")}>Export photo</button>
      <small role="status">{work || (ready ? crop.width + " × " + crop.height + " px · PNG" : "")}</small>
    </div>
  </fieldset>;
}

export default function VisualStudio({files,mode,onResult}: Studio) {
  const [choice,setChoice] = useState<File>();
  const chosen = choice && files.includes(choice) ? choice : files[0];
  const [prev,setPrev] = useState(chosen);
  const [revision,setRevision] = useState(0);
  if (chosen !== prev) { setPrev(chosen); setRevision(revision+1); }
  if (!chosen) return <small>{mode === "pdf" ? "Choose a PDF to fill or sign, or two PDFs to compare." :
    "Choose a photo to crop, draw or replace the background."}</small>;
  return <section className="visual-desk">
    {files.length>1 && <label>Editing
      <select value={files.indexOf(chosen)} onChange={e=>setChoice(files[Number(e.target.value)])}>
        {files.map((file,i)=><option value={i} key={i}>{file.name}</option>)}
      </select>
      <small> Export before switching files to keep your edits.</small>
    </label>}
    {mode==="photo" ? <PhotoDesk key={revision} file={chosen} onResult={onResult} /> :
      <Suspense fallback={<small role="status">Opening PDF tools…</small>}>
        <PdfDesk key={revision} file={chosen} others={files.filter(file=>file!==chosen)} onResult={onResult} />
      </Suspense>}
  </section>;
}
