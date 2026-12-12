"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import type { Annotation, Point } from "@/lib/pdf-annotations";
import "./pdf-editor.css";

type View = ReturnType<PDFPageProxy["getViewport"]>;
type Props = { file: File; marks: Annotation[]; change: (marks: Annotation[]) => void; busy: boolean };

function xy(view: View, point: Point): [number, number] {
  const [x, y] = view.convertToViewportPoint(point.x, point.y);
  return [x, y];
}

function Mark({ mark, view }: { mark: Annotation; view: View }) {
  if (mark.kind === "Text") {
    const [x,y] = xy(view, mark.at);
    return <text x={x} y={y} fill={mark.color} fontFamily="Arial, sans-serif" fontSize={mark.size * view.userUnit}
      xmlSpace="preserve">{mark.text}</text>;
  }
  if (mark.kind === "Highlight") {
    const [x,y] = xy(view, mark.from);
    const [endX,endY] = xy(view, mark.to);
    return <rect x={Math.min(x,endX)} y={Math.min(y,endY)} width={Math.abs(x-endX)} height={Math.abs(y-endY)}
      fill={mark.color} opacity=".4" style={{ mixBlendMode: "multiply" }} />;
  }
  return <polyline points={mark.points.map(p => xy(view, p).join(",")).join(" ")} strokeWidth={mark.size * view.userUnit}
    fill="none" stroke={mark.color} strokeLinecap="round" strokeLinejoin="round" />;
}

export default function PdfEditor({ file, marks, change, busy }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [page, setPage] = useState(1);
  const [view, setView] = useState<View>();
  const [error, setError] = useState("");
  const [mode, setMode] = useState<Annotation["kind"]>("Text");
  const [text, setText] = useState("");
  const [ink, setInk] = useState("#1b366b");
  const [size, setSize] = useState(16);
  const [zoom, setZoom] = useState(1);
  const [redo, setRedo] = useState<Annotation[]>([]);
  const [stroke, setStroke] = useState<Annotation>();

  useEffect(() => {
    let closed = false;
    let task: ReturnType<typeof import("pdfjs-dist").getDocument> | undefined;
    void (async () => {
      const url = new URL("/runtime/pdf/pdf.min.mjs", location.href).href;
      const lib = await import(/* webpackIgnore: true */ url) as typeof import("pdfjs-dist");
      lib.GlobalWorkerOptions.workerSrc = "/runtime/pdf/pdf.worker.min.mjs";
      const data = new Uint8Array(await file.arrayBuffer());
      if (closed) return;
      task = lib.getDocument({ data, isEvalSupported: false, standardFontDataUrl: "/runtime/pdf/standard_fonts/" });
      const doc = await task.promise;
      if (!closed) setPdf(doc);
    })().catch(() => { if (!closed) setError("Cannot open this PDF. Choose a valid, unlocked file."); });
    return () => { closed = true; void task?.destroy(); };
  }, [file]);

  useEffect(() => {
    if (!pdf) return;
    let closed = false;
    let job: ReturnType<PDFPageProxy["render"]> | undefined;
    setView(undefined);
    setStroke(undefined);
    setError("");
    void pdf.getPage(page).then(async source => {
      if (closed || !canvas.current) return;
      const native = source.getViewport({ scale: 1 });
      const scale = 2000 / Math.max(native.width, native.height);
      const viewport = source.getViewport({ scale });
      const target = canvas.current;
      target.width = Math.ceil(viewport.width);
      target.height = Math.ceil(viewport.height);
      job = source.render({ canvas: target, viewport });
      await job.promise;
      if (!closed) setView(native);
    }).catch(() => { if (!closed) setError("Could not display this page."); });
    return () => { closed = true; job?.cancel(); };
  }, [pdf, page]);

  function point(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const fraction = (n: number) => Math.min(1, Math.max(0, n));
    const [x,y] = view!.convertToPdfPoint(fraction((event.clientX - rect.left) / rect.width) * view!.width,
      fraction((event.clientY - rect.top) / rect.height) * view!.height);
    return { x,y };
  }

  function commit(mark: Annotation) {
    change([...marks, mark]);
    setRedo([]);
    setStroke(undefined);
  }

  function start(event: PointerEvent<SVGSVGElement>) {
    if (!event.isPrimary || event.button !== 0 || busy) return;
    const at = point(event);
    if (mode === "Text") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setStroke(mode === "Draw" ? { kind: mode, page, points: [at], color: ink, size: 2 }
      : { kind: mode, page, from: at, to: at, color: "#ffce00", size: 0 });
  }

  function move(event: PointerEvent<SVGSVGElement>, end = false) {
    if (!stroke || !event.isPrimary || busy) return;
    const to = point(event);
    const next = stroke.kind === "Draw" ? { ...stroke, points: [...stroke.points, to] } : { ...stroke, to };
    if (end) commit(next);
    else setStroke(next);
  }

  return <fieldset disabled={busy} className="pdf-editor" aria-label="PDF editor">
    <div className="pdf-toolbar">
      <div className="segments">{(["Text", "Highlight", "Draw"] as const).map(tool =>
        <button type="button" key={tool} aria-pressed={mode === tool} onClick={() => setMode(tool)}>{tool}</button>)}</div>
      {mode === "Text" && <>
        <input aria-label="Annotation text" placeholder="Type a note or name" maxLength={200} value={text} onChange={e => setText(e.target.value)} />
        <select aria-label="Text size" value={size} onChange={e => setSize(Number(e.target.value))}>
          {[8,10,12,14,16,20,24,32,48].map(n => <option key={n} value={n}>{n} pt</option>)}
        </select>
      </>}
      {mode !== "Highlight" && <input aria-label="Ink color" type="color" value={ink} onChange={e => setInk(e.target.value)} />}
      <button type="button" disabled={!marks.length} onClick={() => {
        const last = marks[marks.length - 1]; setPage(last.page); setRedo([...redo,last]); change(marks.slice(0,-1));
      }}>Undo</button>
      <button type="button" disabled={!redo.length} onClick={() => {
        const last = redo[redo.length - 1]; setPage(last.page); change([...marks,last]); setRedo(redo.slice(0,-1));
      }}>Redo</button>
    </div>
    <small>{mode === "Text" ? "Type above, then tap the page to place text. Use Western European characters."
      : mode === "Draw" ? "Drag to draw or sign by hand. This is a visual signature only."
      : "Drag across a passage to highlight it. Use Redact PDF for sensitive text."}</small>
    <div className="pdf-toolbar">
      <button type="button" disabled={page <= 1} onClick={() => setPage(page-1)}>Previous</button>
      <span aria-live="polite">Page {page} of {pdf?.numPages ?? "…"}</span>
      <button type="button" disabled={!pdf || page >= pdf.numPages} onClick={() => setPage(page+1)}>Next</button>
      <select aria-label="PDF zoom" value={zoom} onChange={e => setZoom(Number(e.target.value))}>
        <option value="1">Fit width</option><option value="1.5">150%</option><option value="2">200%</option>
      </select>
      <small role="status">{marks.length} {marks.length === 1 ? "edit" : "edits"}</small>
    </div>
    {error && <p role="alert">{error}</p>}
    {!view && !error && <p role="status">Opening page…</p>}
    <div className="pdf-scroll" key={page} hidden={!view}>
      <div style={{ width: zoom * 100 + "%" }}>
        <canvas ref={canvas} />
        {view && <svg aria-label="PDF annotation surface" viewBox={"0 0 " + view.width + " " + view.height}
          style={{ touchAction: mode === "Text" ? "auto" : "none" }}
          onPointerDown={start} onPointerMove={moveEvent => move(moveEvent)} onPointerUp={e => {
            if (mode === "Text" && text.trim() && e.isPrimary && e.button === 0 && !busy) {
              commit({ kind: mode, page, at: point(e), color: ink, size, text });
            } else move(e,true);
          }} onPointerCancel={() => setStroke(undefined)}>
          {marks.map((mark,i) => mark.page === page && <Mark key={i} mark={mark} view={view} />)}
          {stroke && <Mark mark={stroke} view={view} />}
        </svg>}
      </div>
    </div>
  </fieldset>;
}
