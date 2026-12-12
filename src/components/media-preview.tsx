"use client";

import { TrimControls, type Controls } from "./studio-controls";
import { useEffect, useRef, useState } from "react";

export function useFileUrl(file: File) {
  const [current, setCurrent] = useState<{ file: File; url: string }>();
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setCurrent({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return current?.file === file ? current.url : undefined;
}

export function FileThumbnail({ file }: { file: File }) {
  const url = useFileUrl(file);
  const [failed, setFailed] = useState(false);
  return url && !failed ? <img className="file-thumbnail" src={url} alt="" onError={() => setFailed(true)} /> : null;
}

export function AttachmentThumbnail({ file }: { file: File }) {
  const url = useFileUrl(file);
  const [pdf, setPdf] = useState<string>();
  useEffect(() => {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return;
    let stale = false;
    void (async () => {
      const moduleUrl = new URL("/runtime/pdf/pdf.min.mjs", location.href).href;
      const library = await import(/* webpackIgnore: true */ moduleUrl) as typeof import("pdfjs-dist");
      library.GlobalWorkerOptions.workerSrc = "/runtime/pdf/pdf.worker.min.mjs";
      const task = library.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
      try {
        const page = await (await task.promise).getPage(1);
        const native = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 48 / Math.max(native.width, native.height) });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        if (!stale) setPdf(canvas.toDataURL());
      } finally { await task.destroy(); }
    })().catch(() => undefined);
    return () => { stale = true; };
  }, [file]);
  if (file.type.startsWith("image/")) return <FileThumbnail file={file} />;
  if (file.type.startsWith("video/")) return <video className="file-thumbnail" src={url} preload="metadata" muted aria-hidden="true" />;
  if (pdf) return <img className="file-thumbnail" src={pdf} alt="" />;
  return <span className="file-thumbnail attachment-symbol" aria-hidden="true">{file.type.startsWith("audio/") ? "♫" : "▤"}</span>;
}

export function Comparison({ before, after }: { before: File; after: File }) {
  const original = useFileUrl(before);
  const result = useFileUrl(after);
  const [position, setPosition] = useState(56);
  const interacting = useRef(false);
  const sweeping = useRef(false);
  useEffect(() => {
    if (!original || !result || interacting.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    sweeping.current = true;
    let frame = 0;
    const start = performance.now();
    function sweep(time: number) {
      if (interacting.current) return;
      const progress = Math.min(1, (time - start) / 1050);
      setPosition(Math.round(56 + Math.sin(progress * Math.PI * 2) * 31));
      if (progress < 1) frame = requestAnimationFrame(sweep);
      else sweeping.current = false;
    }
    frame = requestAnimationFrame(sweep);
    return () => { cancelAnimationFrame(frame); sweeping.current = false; };
  }, [original, result]);
  return <section className="compare-panel" aria-label="Before and after">
    <div className="panel-heading"><h3>Before and after</h3><span>{Math.round(after.size / 1000)} KB output</span></div>
    <div className="compare-image" style={{ "--split": position + "%" } as React.CSSProperties}>
      {original && <img src={original} alt="Original image" />}
      {result && <div className="compare-after"><img src={result} alt={after.name} /></div>}
      <div className="compare-divider" aria-hidden="true" />
      <span className="compare-label after">After</span><span className="compare-label before">Before</span>
      <input className="compare-range" type="range" min={0} max={100} value={position} aria-label="Compare before and after"
        onFocus={() => { interacting.current = true; if (sweeping.current) setPosition(56); }}
        onPointerDown={() => { interacting.current = true; }} onKeyDown={() => { interacting.current = true; }}
        onChange={(event) => { interacting.current = true; setPosition(Number(event.target.value)); }} />
    </div>
  </section>;
}

function AudioPreview({ file, url, trim }: { file: File; url: string; trim?: Controls }) {
  const [player, setPlayer] = useState<HTMLAudioElement>();
  const [peaks, setPeaks] = useState<number[]>([]);
  useEffect(() => {
    if (typeof AudioContext === "undefined") return;
    let mounted = true;
    const audio = new AudioContext();
    void file.arrayBuffer().then((bytes) => audio.decodeAudioData(bytes)).then((decoded) => {
      const samples = decoded.getChannelData(0);
      const stride = Math.max(1, Math.floor(samples.length / 72));
      const columns = Array.from({ length: 72 }, (_, index) => {
        let maximum = 0;
        for (let i = index * stride; i < Math.min(samples.length, (index + 1) * stride); i += Math.max(1, Math.floor(stride / 180))) {
          maximum = Math.max(maximum, Math.abs(samples[i]));
        }
        return Math.max(6, maximum * 100);
      });
      if (mounted) setPeaks(columns);
    }).catch(() => undefined).finally(() => { if (audio.state !== "closed") void audio.close(); });
    return () => { mounted = false; };
  }, [file]);
  return <div className="audio-preview">
    {peaks.length > 0 && <div className="audio-wave" role="img" aria-label="Audio waveform">
      {peaks.map((peak, index) => <i key={index} style={{ height: peak + "%" }} />)}
    </div>}
    <audio src={url} controls aria-label="Audio preview" onLoadedMetadata={e => setPlayer(e.currentTarget)} />
    {player && trim && <TrimControls {...trim} media={player} />}
  </div>;
}

function waitForVideo(video: HTMLVideoElement, event: string, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const wait = AbortSignal.any([signal, AbortSignal.timeout(5000)]);
    wait.addEventListener("abort", () => reject(wait.reason), { once: true });
    video.addEventListener(event, () => resolve(), { once: true, signal: wait });
    video.addEventListener("error", () => reject(new Error("Preview unavailable.")), { once: true, signal: wait });
  });
}

function VideoPreview({ url, label, trim }: { url: string; label: string; trim?: Controls }) {
  const [player, setPlayer] = useState<HTMLVideoElement>();
  const [frames, setFrames] = useState<string[]>([]);
  useEffect(() => {
    const stop = new AbortController();
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    const canvas = document.createElement("canvas");
    const drawing = canvas.getContext("2d");
    if (!drawing) return;
    const context = drawing;
    async function capture() {
      const loading = waitForVideo(video, "loadedmetadata", stop.signal);
      video.src = url;
      await loading;
      if (!Number.isFinite(video.duration) || video.duration < 0.1 || !video.videoWidth) return;
      canvas.width = 112;
      canvas.height = Math.max(1, Math.round(112 * video.videoHeight / video.videoWidth));
      const thumbnails = [];
      for (let index = 0; index < 6; index++) {
        const seeking = waitForVideo(video, "seeked", stop.signal);
        video.currentTime = (index + 0.5) * video.duration / 6;
        await seeking;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        thumbnails.push(canvas.toDataURL("image/webp", .62));
      }
      if (!stop.signal.aborted) setFrames(thumbnails);
    }
    void capture().catch(() => undefined);
    return () => { stop.abort(); video.removeAttribute("src"); video.load(); };
  }, [url]);
  return <div className="video-preview">
    <video src={url} controls preload="metadata" playsInline aria-label={label} onLoadedMetadata={e => setPlayer(e.currentTarget)} />
    {frames.length > 0 && <div className="video-strip" aria-label="Video thumbnail strip">
      {frames.map((frame, index) => <img src={frame} alt={"Frame " + (index + 1)} key={index} />)}
    </div>}
    {player && trim && <TrimControls {...trim} media={player} />}
  </div>;
}

export function MediaPreview({ file, kind, trim }: { file: File; kind: "audio" | "video"; trim?: Controls }) {
  const url = useFileUrl(file);
  if (!url) return null;
  if (kind === "audio") return <AudioPreview trim={trim} file={file} url={url} />;
  if (file.type === "image/gif" || /\.gif$/i.test(file.name)) return <img src={url} alt="Animated GIF preview" />;
  return <VideoPreview trim={trim} url={url} label={file.name} />;
}
