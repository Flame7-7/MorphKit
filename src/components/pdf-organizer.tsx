"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Sheet } from "@/tools/pdf/pdfOrganize";
import "./pdf-organizer.css";

type Props = {
  file: File; layout?: Sheet[]; busy: boolean;
  change: (pages: Sheet[]) => void;
};

function Thumbnail({ pdf, sheet }: { pdf: PDFDocumentProxy; sheet: Sheet }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const canvas = ref.current!;
    let closed = false;
    let cancel: (() => void) | undefined;
    setFailed(false);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void pdf.getPage(sheet.page).then(async page => {
        if (closed) return;
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 250 / Math.max(base.width, base.height) });
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const job = page.render({ canvas, viewport });
        cancel = () => job.cancel();
        await job.promise;
      }).catch(() => { if (!closed) setFailed(true); });
    }, { rootMargin: "160px" });
    observer.observe(canvas);
    return () => { closed = true; cancel?.(); observer.disconnect(); };
  }, [pdf, sheet.page]);
  return <span className="sheet-preview">
    <canvas hidden={failed} ref={ref} style={{ transform: "rotate(" + sheet.rotation + "deg)" }} />
    {failed && <small>Preview unavailable</small>}
  </span>;
}

export default function PdfOrganizer({ file, layout, change, busy }: Props) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [error, setError] = useState("");
  const [index, select] = useState(0);
  const [history, setHistory] = useState<Sheet[][]>([]);
  const drag = useRef<number | null>(null);
  const [target, setTarget] = useState<number>();

  useEffect(() => {
    let closed = false;
    let task: ReturnType<typeof import("pdfjs-dist").getDocument> | undefined;
    void (async () => {
      const url = new URL("/runtime/pdf/pdf.min.mjs", location.href).href;
      const lib = await import(/* webpackIgnore: true */ url) as typeof import("pdfjs-dist");
      lib.GlobalWorkerOptions.workerSrc = "/runtime/pdf/pdf.worker.min.mjs";
      const data = new Uint8Array(await file.arrayBuffer());
      if (closed) return;
      task = lib.getDocument({ data, isEvalSupported: false, standardFontDataUrl: "/runtime/pdf/standard_fonts/",
        cMapUrl: "/runtime/pdf/cmaps/", cMapPacked: true, wasmUrl: "/runtime/pdf/wasm/" });
      const source = await task.promise;
      if (closed) return;
      if (source.numPages > 500) setError("Use Split PDF first. The organizer supports up to 500 pages.");
      else setPdf(source);
    })().catch(() => { if (!closed) setError("Choose an unlocked, valid PDF."); });
    return () => { closed = true; void task?.destroy(); };
  }, [file]);

  if (error) return <p role="alert">{error}</p>;
  if (!pdf) return <p role="status">Opening pages…</p>;
  const pages = layout ?? Array.from({ length: pdf.numPages }, (_, i) => ({ page: i + 1, rotation: 0 }));
  const selected = pages[index];
  function apply(next: Sheet[], at = index) {
    setHistory([...history.slice(-49), pages]);
    select(Math.min(at, next.length - 1));
    change(next);
  }
  function move(from: number, to: number) {
    if (from === to || busy) return;
    const next = pages.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    apply(next, to);
  }
  return <fieldset className="organizer" disabled={busy} aria-label="Page organizer">
    <div className="sheet-actions">
      <button type="button" disabled={index === 0} onClick={() => move(index,index-1)}>Move earlier</button>
      <button type="button" disabled={index === pages.length-1} onClick={() => move(index,index+1)}>Move later</button>
      <button type="button" onClick={() => apply(pages.map((s,i) => i === index ? { ...s, rotation: (s.rotation+90)%360 } : s))}>Rotate 90°</button>
      <button type="button" disabled={pages.length >= 500} onClick={() => apply([...pages.slice(0,index), selected, ...pages.slice(index)],index+1)}>Duplicate</button>
      <button type="button" disabled={pages.length === 1} onClick={() => apply(pages.filter((_,i) => i !== index))}>Delete</button>
      <button type="button" disabled={!history.length} onClick={() => {
        const previous = history[history.length-1];
        change(previous); select(Math.min(index,previous.length-1)); setHistory(history.slice(0,-1));
      }}>Undo</button>
    </div>
    <p role="status">Page {index+1} of {pages.length} · Original {selected.page} · {selected.rotation}°</p>
    <div className="sheet-grid">
      {pages.map((sheet,i) => <button key={i} type="button" aria-pressed={i === index} data-target={target === i || undefined}
        aria-label={"Position " + (i+1) + ", original page " + sheet.page} onClick={() => select(i)} draggable={!busy}
        onDragStart={e => { drag.current = i; e.dataTransfer.setData("application/x-morphkit-page",String(sheet.page)); }}
        onDragOver={e => { if (drag.current !== null) { e.preventDefault(); setTarget(i); } }}
        onDragEnd={() => { drag.current = null; setTarget(undefined); }}
        onDrop={e => { if (drag.current !== null) { e.preventDefault(); move(drag.current,i); } }}>
        <Thumbnail pdf={pdf} sheet={sheet} />
        <span>{i+1}<small>Original {sheet.page}</small></span>
      </button>)}
    </div>
    <small>Drag pages or select one and use the controls. Export creates a new PDF. Bookmarks, form behavior and digital signatures may be lost.</small>
  </fieldset>;
}
