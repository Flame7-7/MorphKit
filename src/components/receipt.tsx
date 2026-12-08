"use client";

import { useEffect, useRef, useState } from "react";
import type { ToolResult } from "@/lib/runner";
import { Comparison, MediaPreview, useFileUrl } from "./media-preview";

function fileSize(bytes: number) {
  if (bytes < 1000) return bytes + " B";
  if (bytes < 1_000_000) return (bytes / 1000).toFixed(1) + " KB";
  return (bytes / 1_000_000).toFixed(1) + " MB";
}

function Download({ file }: { file: File }) {
  const url = useFileUrl(file);
  return <a href={url} download={file.name} aria-label={"Download " + file.name}>Download</a>;
}

function ImageResult({ file }: { file: File }) {
  const url = useFileUrl(file);
  return url ? <img className="result-image" src={url} alt={file.name} /> : null;
}

export function Receipt({ sentence, result, files, comparison, seconds, jev, reset }: {
  sentence: string;
  result: ToolResult;
  files: File[];
  comparison?: File;
  seconds: number;
  jev: boolean;
  reset: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  const before = files.reduce((sum, file) => sum + file.size, 0);
  const after = result.kind === "text" ? new Blob([result.text]).size : result.files.reduce((sum, file) => sum + file.size, 0);
  const change = before ? Math.round((after - before) * 100 / before) : 0;
  const size = before
    ? fileSize(before) + " → " + fileSize(after) + " (" + (change > 0 ? "+" : "") + change.toString().replace("-", "−") + "%)"
    : fileSize(after);

  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); setCopied(true); }
    catch { setError("Select the result to copy it manually."); }
  }

  async function downloadZip(outputs: File[]) {
    setZipping(true);
    setError("");
    try {
      const { createZip } = await import("@/lib/file-tools");
      const zip = await createZip(outputs);
      const url = URL.createObjectURL(zip);
      const link = document.createElement("a");
      link.href = url;
      link.download = zip.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t create a ZIP.");
    } finally {
      setZipping(false);
    }
  }

  const media = result.kind === "video" || result.kind === "audio" ? result.files[0] : undefined;
  return <section className="receipt" aria-label="Result">
    <h1 ref={heading} tabIndex={-1} className="receipt-sentence">{sentence}</h1>
    <p className="receipt-meta">{size} · {seconds.toFixed(1)} s · {jev ? "files and results stayed on this device" : "never left this device"}</p>
    <div className="receipt-actions">
      {result.kind === "text" ? <button type="button" onClick={() => void copy(result.text)}>{copied ? "Copied" : "Copy"}</button>
        : result.files.length > 1 ? <button type="button" aria-label="Download all (ZIP)" disabled={zipping}
          onClick={() => void downloadZip(result.files)}>{zipping ? "Creating ZIP…" : "Download ZIP"}</button> : null}
      {result.kind !== "text" && result.files.length === 1 &&
        <Download file={result.files[0]} />}
      <button type="button" className="quiet" onClick={reset}>Do another</button>
    </div>
    {result.kind === "text" && <textarea className="plain-text" aria-label="Text result" readOnly value={result.text} />}
    {comparison && files[0] && <Comparison before={files[0]} after={comparison} />}
    {result.kind === "images" && <div className="file-exports">
      {result.files.map((file, index) => <ImageResult key={file.name + index} file={file} />)}
    </div>}
    {media && (result.kind === "audio" || result.kind === "video") && <MediaPreview file={media} kind={result.kind} />}
    {error && <p role="alert">{error}</p>}
    <span className="sr-only" role="status">Workflow complete. {sentence}</span>
  </section>;
}
