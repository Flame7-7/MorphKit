"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { ToolResult } from "@/lib/runner";
import { parsePlan, type Plan } from "@/lib/workflow";
import { Comparison, FileThumbnail, MediaPreview, useFileUrl } from "./media-preview";

function Download({ file }: { file: File }) {
  return <a className="primary" href={useFileUrl(file)} download={file.name} aria-label={"Download " + file.name}>Download</a>;
}

function ImageOutput({ file }: { file: File }) {
  const src = useFileUrl(file);
  return src && <img className="image-output" alt={file.name} src={src} />;
}

export function CopyResult({ value, large = false }: { value: string; large?: boolean }) {
  const [message, setMessage] = useState("");
  return <><button type="button" className={large ? "large-result" : "quiet"}
    aria-label={large ? "Copy result: " + value : undefined} onClick={() => {
      void navigator.clipboard.writeText(value).then(() => setMessage("Copied"), () => setMessage("Copy unavailable"));
    }}>{large ? value : message || "Copy"}</button>
    {large && <span className="sr-only" role="status">{message}</span>}</>;
}

export function TextOutput({ value }: { value: string }) {
  return <div className="text-pane"><label><span>Result</span><textarea readOnly className="plain-text" aria-label="Text result"
    value={value} placeholder="Your result appears here" /></label>
    <div className="pane-meta"><TextCount value={value} />{value && <CopyResult value={value} />}</div></div>;
}

export function TextCount({ value }: { value: string }) {
  const [lines,words] = useMemo(() => {
    let count = 0, breaks = 0, space = true;
    for (const char of value) {
      if (char === "\n") breaks++;
      const next = /\s/.test(char);
      if (!next && space) count++;
      space = next;
    }
    return [value ? breaks + 1 : 0,count];
  },[value]);
  return <small>{words} {words === 1 ? "word" : "words"} · {value.length} chars · {lines} {lines === 1 ? "line" : "lines"}</small>;
}

export function ColorOutput({ value, source }: { value: string; source: string }) {
  const [formats, setFormats] = useState<string[]>([]);
  const color = source.trim();
  const hex = /^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(color) ? color : undefined;
  useEffect(() => {
    setFormats([]);
    if (!hex) return;
    let stale = false;
    void import("@/lib/runner").then(async ({ runWorkflow }) => {
      const results = await Promise.all((["colorHex", "colorRgb", "colorHsl", "colorHsv", "colorCmyk"] as const)
        .map((tool) => runWorkflow(parsePlan({ steps: [{ tool, options: {} }] }), { kind: "text", text: hex })));
      if (!stale) setFormats(results.flatMap((result) => result.kind === "text" ? [result.text] : []));
    }).catch(() => undefined);
    return () => { stale = true; };
  }, [hex]);
  const lines = [...new Set([...value.split("\n"), ...formats])];
  return <div className="color-result" style={hex ? { backgroundColor: hex } : undefined}><div>
    {lines.map((line) => <CopyResult key={line} value={line} large />)}
  </div></div>;
}

function size(bytes: number) {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 1 }).format(bytes / (bytes >= 1e6 ? 1e6 : bytes >= 1000 ? 1000 : 1)) +
    (bytes >= 1e6 ? " MB" : bytes >= 1000 ? " KB" : " B");
}

function formatLabel(files: File[]) {
  const formats = new Set(files.map(({ name }) => {
    const extension = /\.([a-z\d]{1,8})$/i.exec(name)?.[1].toUpperCase();
    return extension === "JPEG" ? "JPG" : extension;
  }));
  return formats.size === 1 ? formats.values().next().value : undefined;
}

function ResultSize({ before, after, source, target, tracksSize }: {
  before: number; after: number; source?: string; target?: string; tracksSize: boolean;
}) {
  const [display, setDisplay] = useState(after);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setDisplay(after); return; }
    let frame: number;
    const start = performance.now();
    const tick = (time: number) => {
      const fraction = Math.min(1, Math.max(0, (time - start) / 300));
      setDisplay(Math.round(after * (1 - (1 - fraction) ** 3)));
      if (fraction < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [after]);
  const delta = before ? Math.round((after - before) * 100 / before) : 0;
  const conversion = source && target && source !== target;
  return <small aria-label={(conversion ? source + " to " + target + ", " : "") + size(after) +
    (tracksSize && delta < 0 ? ", " + Math.abs(delta) + " percent smaller" : "")}>
    <span aria-hidden="true">
      {conversion ? source + " → " + target + " · " : tracksSize && before ? size(before) + " → " : ""}
      {size(display)}
      {tracksSize && before > 0 && (delta < 0
        ? <> · <span className="size-saved">{delta}%</span></>
        : after > before ? " · grew by " + size(after - before) : null)}
    </span>
  </small>;
}

export function FileResult({ result, inputs, comparisons, controls, jev, plan }: {
  result?: Exclude<ToolResult, { kind: "text" }>; inputs: File[]; comparisons: File[]; controls?: ReactNode; jev: boolean; plan: Plan;
}) {
  const [index, setIndex] = useState(0);
  const [error, setError] = useState("");
  const [zipping, setZipping] = useState(false);
  const images = result && comparisons.length ? comparisons : result?.kind === "images" ? result.files : [];
  const selected = Math.min(index, images.length - 1);
  const original = inputs[selected]?.type.startsWith("image/") ? inputs[selected] : undefined;
  const before = inputs.reduce((sum, file) => sum + file.size, 0);
  const after = result?.files.reduce((sum, file) => sum + file.size, 0) ?? 0;
  const tracksSize = plan.steps.some(({ tool }) => /compress|resize|optimize/i.test(tool));
  const opaqueOutput = result?.kind === "images" && result.files.some(({ type }) => type === "image/jpeg" || type === "image/bmp");
  const [hasAlpha, setHasAlpha] = useState(false);
  useEffect(() => {
    setHasAlpha(false);
    const source = inputs[0];
    if (!opaqueOutput || !source || (!source.type.startsWith("image/") && !/\.(png|webp|avif|gif)$/i.test(source.name))) return;
    let stale = false;
    void createImageBitmap(source).then((bitmap) => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = Math.min(256, bitmap.width);
        canvas.height = Math.min(256, bitmap.height);
        const context = canvas.getContext("2d");
        if (!context || stale) return;
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        setHasAlpha(pixels.some((value, index) => index % 4 === 3 && value < 255));
      } finally { bitmap.close(); }
    }).catch(() => undefined);
    return () => { stale = true; };
  }, [inputs[0], opaqueOutput]);
  async function zip(files: File[]) {
    setZipping(true);
    setError("");
    try {
      const { createZip } = await import("@/lib/file-tools");
      const archive = await createZip(files);
      const url = URL.createObjectURL(archive);
      const link = document.createElement("a");
      link.href = url;
      link.download = archive.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch { setError("Couldn’t create the ZIP."); }
    finally { setZipping(false); }
  }
  return <section aria-label={result ? "Result" : "File options"} className="file-result">
    {selected >= 0 && original && <Comparison key={selected} before={original} after={images[selected]} />}
    {selected >= 0 && !original && <ImageOutput file={images[selected]} />}
    {images.length > 1 && <div className="filmstrip" aria-label="Processed images">{images.map((file, i) =>
      <button key={i} type="button" aria-label={"Preview " + file.name} aria-pressed={selected === i} onClick={() => setIndex(i)}>
        <FileThumbnail file={file} /></button>)}</div>}
    {(result?.kind === "video" || result?.kind === "audio") && result.files[0] &&
      <MediaPreview key={result.files[0].name + result.files[0].lastModified} file={result.files[0]} kind={result.kind} />}
    {controls}
    {opaqueOutput && (hasAlpha || plan.steps.some(({ tool }) => tool === "imageBackground")) &&
      <p className="quiet-status">Download PNG by choosing PNG as the output format to keep transparency.</p>}
    {result && <div className="result-actions"><ResultSize before={before} after={after}
      source={formatLabel(inputs)} target={formatLabel(result.files)} tracksSize={tracksSize} />
      {result.files.length === 1 ? <Download file={result.files[0]} /> : result.files.length > 1 &&
        <button type="button" className="primary" aria-label="Download all (ZIP)" disabled={zipping}
          onClick={() => void zip(result.files)}>{zipping ? "Creating ZIP…" : "Download ZIP"}</button>}</div>}
    {result && result.files.length > 1 && <details className="batch-output">
      <summary>Individual downloads · {result.files.length} files</summary>
      <ul>{result.files.map((file,i) => <li key={i}><span>{file.name}</span><small>{size(file.size)}</small><Download file={file} /></li>)}</ul>
    </details>}
    {result && <span className="sr-only">{jev ? "Files and results stayed on this device" : "Never left this device"}</span>}
    {error && <p role="alert">{error}</p>}
  </section>;
}

export function PdfStrip({ file, operation, options }: { file: File; operation: string; options: Record<string, string | number> }) {
  const [pages, setPages] = useState<string[]>([]);
  useEffect(() => {
    let stale = false;
    setPages([]);
    void (async () => {
      const main = new URL("/runtime/pdf/pdf.min.mjs", location.origin).href;
      const pdf = await import(/* webpackIgnore: true */ main) as typeof import("pdfjs-dist");
      pdf.GlobalWorkerOptions.workerSrc = "/runtime/pdf/pdf.worker.min.mjs";
      const task = pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false,
        standardFontDataUrl: "/runtime/pdf/standard_fonts/", cMapUrl: "/runtime/pdf/cmaps/", cMapPacked: true,
        wasmUrl: "/runtime/pdf/wasm/" });
      try {
        const document = await task.promise;
        const thumbnails: string[] = [];
        for (let i = 1; i <= Math.min(document.numPages, 24) && !stale; i++) {
          const page = await document.getPage(i);
          const view = page.getViewport({ scale: 72 / page.getViewport({ scale: 1 }).width });
          const canvas = window.document.createElement("canvas");
          canvas.width = Math.ceil(view.width);
          canvas.height = Math.ceil(view.height);
          await page.render({ canvas, viewport: view }).promise;
          thumbnails.push(canvas.toDataURL());
        }
        if (!stale) setPages(thumbnails);
      } finally { await task.destroy(); }
    })().catch(() => undefined);
    return () => { stale = true; };
  }, [file]);
  const indexes = pages.map((_, i) => i + 1);
  const ranges = String(options.pages ?? options.order ?? "").split(",").flatMap((part) => {
    if (!/^\s*\d+(?:\s*-\s*\d+)?\s*$/.test(part)) return [];
    const [start, end = start] = part.trim().split("-").map(Number);
    return indexes.filter((index) => index >= Math.min(start, end) && index <= Math.max(start, end))
      .sort((a, b) => start <= end ? a - b : b - a);
  });
  const order = /reorder|arrange/i.test(operation) && ranges.length ? ranges : indexes;
  const removed = /delete|remove/i.test(operation) ? new Set(ranges) : new Set<number>();
  return pages.length > 0 && <div className="filmstrip pdf-strip" aria-label="PDF page preview">
    {order.map((index, position) => <figure key={position} data-removed={removed.has(index) || undefined}>
      <img src={pages[index - 1]} alt={"Page " + index} style={{ transform: "rotate(" + Number(options.degrees ?? options.rotation ?? options.angle ?? 0) + "deg)" }} />
      <figcaption>{index}</figcaption></figure>)}</div>;
}
