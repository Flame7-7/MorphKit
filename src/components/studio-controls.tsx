"use client";

import { useEffect, useRef, useState } from "react";
import type { Options } from "@/tools/types";
import { toolDetails } from "@/lib/tools";
import { optionLabel } from "./sentence-model";

export type Controls = { options: Options; change: (patch: Options) => void; busy: boolean };

export function PhotoControls({ options, change, busy }: Controls) {
  const fields = Object.entries(toolDetails("imageEdit").fields);
  return <fieldset className="photo-controls" disabled={busy} aria-label="Photo adjustments">
    <div className="studio-row">
      {fields.map(([key,field]) => field.type === "select" && <label key={key}>{field.label}
        <select value={options[key]} onChange={e => change({ [key]: e.target.value })}>
          {field.values.map(value => <option key={value} value={value}>{optionLabel(value)}{key === "rotation" && "°"}</option>)}
        </select>
      </label>)}
    </div>
    <div className="studio-row">
      {fields.map(([key,field]) => field.type === "number" && <label key={key}>
        <span>{field.label} <output>{options[key]}</output></span>
        <input type="range" aria-label={field.label} min={field.min} max={field.max} value={options[key]}
          onChange={e => change({ [key]: e.target.valueAsNumber })} />
      </label>)}
    </div>
    <div className="studio-actions">
      <button type="button" onClick={() => change({ brightness: 5, contrast: 10, saturation: 22 })}>Vivid</button>
      <button type="button" onClick={() => change({ brightness: 0, contrast: 8, saturation: -100 })}>Mono</button>
      <button type="button" onClick={() => change({ brightness: 8, contrast: -12, saturation: -20 })}>Soft</button>
      <button type="button" className="quiet" onClick={() => change(Object.fromEntries(fields.map(([key,f]) => [key,f.default])))}>Reset</button>
    </div>
  </fieldset>;
}

function time(value: number) {
  return Math.floor(value / 60) + ":" + String(Math.floor(value % 60)).padStart(2,"0");
}

export function TrimControls({ media, options, busy, change }: Controls & { media: HTMLMediaElement }) {
  const [length, setLength] = useState(media.duration);
  const [playing, setPlaying] = useState(false);
  const [error,setError] = useState("");
  const preview = useRef(false);
  const max = Math.min(600, Math.ceil(length));
  const start = Number(options.start);
  const end = Math.min(Number(options.end), max);
  useEffect(() => {
    function update() { setLength(media.duration); }
    function pause() { preview.current = false; setPlaying(false); }
    function tick() {
      if (preview.current && media.currentTime >= end) { media.pause(); media.currentTime = end; }
    }
    media.addEventListener("durationchange",update);
    media.addEventListener("pause",pause);
    media.addEventListener("timeupdate",tick);
    return () => {
      media.removeEventListener("durationchange",update);
      media.removeEventListener("pause",pause);
      media.removeEventListener("timeupdate",tick);
    };
  }, [media,end]);

  if (!Number.isFinite(max) || max < 1) return null;
  const left = Math.min(start, max - 1);
  function seek(value: number, edge: "start" | "end") {
    media.pause();
    media.currentTime = Math.min(value,length);
    change({start: edge === "start" ? value : left, end: edge === "end" ? value : end});
  }
  return <fieldset className="trim-controls" aria-label="Trim selection" disabled={busy}>
    <div className="clip-track" aria-hidden="true"><span style={{ marginLeft: left / length * 100 + "%", width: (Math.min(end,length) - left) / length * 100 + "%" }} /></div>
    <div className="studio-row">
      <label>Start · {time(left)}<input type="range" aria-label="Trim start" value={left} min={0} max={end-1}
        onChange={e => seek(e.target.valueAsNumber,"start")} /></label>
      <label>End · {end > length ? length.toFixed(1) + " s" : time(end)}<input type="range" aria-label="Trim end" value={end} min={left+1} max={max}
        onChange={e => seek(e.target.valueAsNumber,"end")} /></label>
    </div>
    <div className="studio-actions">
      <button type="button" onClick={() => {
        if (playing) { media.pause(); return; }
        setError(""); media.currentTime = left; preview.current = true;
        void media.play().then(() => setPlaying(!media.paused)).catch(() => { setError("Preview unavailable."); preview.current = false; });
      }}>{playing ? "Pause selection" : "Preview selection"}</button>
      <small>{(Math.min(end,length)-left).toFixed(1)} s selected · {length.toFixed(1)} s total</small>
    </div>
    {start >= max && <p role="alert">Start is past the end of the clip. Move a slider to choose another range.</p>}
    {length > 600 && <small>Selection is limited to the first 10 minutes.</small>}
    {error && <small role="status">{error}</small>}
  </fieldset>;
}
