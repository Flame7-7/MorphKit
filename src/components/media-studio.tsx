"use client";

import { useEffect, useRef, useState } from "react";
import { checkSources, clock, initialCut, maxCuts, minCut, outputDuration, splitCut, time, timelineDuration,
  updateCut, type Cut, type MediaSource } from "@/lib/media-timeline";
import { renderTimeline } from "@/lib/media-render";
import "./media-studio.css";

type Props = { files: File[]; onResult: (files: File[]) => void };
type Session = { sources: MediaSource[]; video: boolean };

function inspect(file: File, url: string, video: boolean, signal: AbortSignal) {
  return new Promise<MediaSource>((resolve, reject) => {
    const element = document.createElement(video ? "video" : "audio");
    const fail = () => reject(new Error("Can't play " + file.name + " here. Try an MP4, WebM, WAV or MP3 file."));
    signal.addEventListener("abort", () => {
      element.removeAttribute("src");
      element.load();
      fail();
    }, { once: true });
    element.onerror = fail;
    element.onloadedmetadata = () => {
      const duration = Math.floor(element.duration * 1000) / 1000;
      const width = element instanceof HTMLVideoElement ? element.videoWidth : 0;
      const height = element instanceof HTMLVideoElement ? element.videoHeight : 0;
      if (!Number.isFinite(duration) || duration < minCut || (video && (!width || !height))) return fail();
      resolve({ file, url, duration, width, height });
    };
    element.preload = "metadata";
    element.src = url;
  });
}

export default function MediaStudio({ files, onResult }: Props) {
  const [session, setSession] = useState<Session>();
  const [error, setError] = useState("");
  // Match by File identity even if a parent re-renders with a fresh list.
  const [inputs, setInputs] = useState(files);
  if (inputs.length !== files.length || files.some((file, i) => file !== inputs[i])) {
    setInputs(files); setSession(undefined); setError("");
  }
  useEffect(() => {
    if (!inputs.length) return;
    const abort = new AbortController();
    const urls: string[] = [];
    const open = async () => {
      const video = checkSources(inputs);
      const deadline = AbortSignal.any([abort.signal, AbortSignal.timeout(15000)]);
      const sources = await Promise.all(inputs.map(file => {
        const url = URL.createObjectURL(file);
        urls.push(url);
        return inspect(file, url, video, deadline);
      }));
      if (!abort.signal.aborted) setSession({ video, sources });
    };
    void open().catch((err: unknown) => {
      if (!abort.signal.aborted) setError(err instanceof Error ? err.message : "Could not read these files.");
    });
    return () => { abort.abort(); urls.forEach(url => URL.revokeObjectURL(url)); };
  }, [inputs]);
  if (error) return <p role="alert">{error}</p>;
  if (!inputs.length) return <small>Choose up to four videos or four audio files, 48 MiB total. Export a single timeline or separate clips.</small>;
  if (!session) return <p role="status">Reading clips…</p>;
  return <Timeline {...session} onResult={onResult} />;
}

function Wave({ source }: { source: MediaSource }) {
  const [bars, setBars] = useState<number[]>([]);
  useEffect(() => {
    if (source.duration > 600 || typeof OfflineAudioContext === "undefined") return;
    let stale = false;
    const decode = async () => {
      // Low-rate decode bounds memory for the preview. The original bytes go to FFmpeg.
      const reader = new OfflineAudioContext(1, 1, 8000);
      const data = await reader.decodeAudioData(await source.file.arrayBuffer());
      if (stale) return;
      const samples = data.getChannelData(0);
      const span = samples.length / 144;
      setBars(Array.from({ length: 144 }, (_, i) => {
        let peak = 0;
        for (let j = Math.floor(i * span); j < Math.floor((i + 1) * span); j++) {
          peak = Math.max(peak, Math.abs(samples[j]));
        }
        return Math.max(.04, Math.min(1, Math.sqrt(peak)));
      }));
    };
    void decode().catch(() => undefined);
    return () => { stale = true; };
  }, [source]);
  return bars.length ? <svg viewBox="0 0 432 60" role="img" aria-label="Source waveform" preserveAspectRatio="none">
    {bars.map((amp, i) => <rect key={i} x={3*i} width="2" y={30-amp*30} height={60*amp} />)}
  </svg> : <span className="track-guide" />;
}

type Edit = { cuts: Cut[]; selected: number };

function Timeline({ sources, video, onResult }: Session & Pick<Props, "onResult">) {
  const [edit, setEdit] = useState<Edit>(() => ({
    cuts: sources.map((s,i) => initialCut(i, s.duration)), selected: 0,
  }));
  const [past, setPast] = useState<Edit[]>([]);
  const [future, setFuture] = useState<Edit[]>([]);
  const [position, setPosition] = useState(0);
  const [separate, setSeparate] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  const player = useRef<HTMLMediaElement | null>(null);
  const strip = useRef<HTMLOListElement>(null);
  const drag = useRef<number | null>(null);
  const { cuts, selected } = edit;
  const cut = cuts[selected];
  const source = sources[cut.source];
  const Player = video ? "video" : "audio";
  const maxFade = Math.floor(outputDuration(cut)*50)/100;
  const total = timelineDuration(cuts);

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    const container = strip.current;
    const tile = container?.children[selected];
    if (!container || !tile) return;
    const bounds = tile.getBoundingClientRect();
    const frame = container.getBoundingClientRect();
    if (bounds.left < frame.left) container.scrollLeft -= frame.left - bounds.left + 3;
    if (bounds.right > frame.right) container.scrollLeft += bounds.right - frame.right + 3;
  }, [selected]);
  useEffect(() => {
    const media = player.current;
    if (!media) return;
    media.playbackRate = cut.speed;
    media.pause();
    media.currentTime = cut.start;
    setPosition(cut.start);
  }, [selected, source, cut.speed, cut.start, cut.end]);

  function change(cuts: Cut[], next = selected) {
    setPast(prev => [...prev.slice(-59), edit]); setFuture([]);
    setEdit({ cuts, selected: next });
    setError(""); setStatus("");
  }
  function patch(values: Partial<Cut>) {
    change(cuts.map((item, i) => i === selected ? updateCut(item, values) : item));
  }
  function move(index: number, target: number) {
    if (target === index || target < 0 || target >= cuts.length) return;
    const next = [...cuts]; next.splice(target, 0, ...next.splice(index, 1)); change(next, target);
  }
  function seek(t: number) {
    const media = player.current;
    if (!media) return;
    media.pause();
    media.currentTime = t;
    setPosition(t);
  }
  function startPreview() {
    const media = player.current;
    if (!media) return;
    media.currentTime = cut.start; media.playbackRate = cut.speed;
    void media.play().catch(() => setError("The browser could not preview this clip."));
  }
  async function render() {
    if (active.current) return;
    player.current?.pause();
    const task = new AbortController();
    active.current = task;
    setBusy(true); setError("");
    try {
      const files = await renderTimeline(sources, cuts, separate, task.signal, setStatus);
      if (!task.signal.aborted) {
        onResult(files);
        setStatus("");
      }
    } catch (err) {
      if (task.signal.aborted) setStatus("Export cancelled.");
      else {
        setStatus("");
        setError(err instanceof Error ? err.message : "Export failed.");
      }
    } finally {
      active.current = null;
      setBusy(false);
    }
  }
  const splitOK = position >= cut.start + minCut && position <= cut.end - minCut && cuts.length < maxCuts;
  return <div className="media-edit">
    <fieldset disabled={busy}>
      <header>
        <h3>{cuts.length} {cuts.length === 1 ? "clip" : "clips"} · {clock(total)}</h3>
        <button type="button" disabled={!past.length} onClick={() => {
          setEdit(past[past.length - 1]); setPast(past.slice(0,-1)); setFuture([edit, ...future]); setError(""); setStatus("");
        }}>Undo</button>
        <button type="button" disabled={!future.length} onClick={() => {
          setEdit(future[0]); setFuture(future.slice(1)); setPast([...past, edit]); setError(""); setStatus("");
        }}>Redo</button>
      </header>
      <ol ref={strip} aria-label="Timeline">
        {cuts.map((item, index) => <li key={index} style={{ flexGrow: outputDuration(item) }}>
          <button type="button" draggable={!busy} aria-pressed={selected === index}
            aria-label={"Clip " + (index + 1) + ", " + sources[item.source].file.name}
            onDragStart={e => { drag.current = index; e.dataTransfer.setData("text/plain", String(index)); }}
            onDragEnd={() => { drag.current = null; }}
            onDragOver={e => { if (drag.current !== null) e.preventDefault(); }}
            onDrop={e => { if (drag.current !== null) { e.preventDefault(); move(drag.current, index); drag.current = null; } }}
            onClick={() => setEdit({ cuts, selected: index })}>
            <strong>{index+1} · {clock(outputDuration(item))}</strong>
            <span>{sources[item.source].file.name}</span>
          </button>
        </li>)}
      </ol>
      <div className="cut-buttons">
        <button type="button" disabled={selected === 0} onClick={() => move(selected, selected-1)}>Move earlier</button>
        <button type="button" disabled={selected === cuts.length-1} onClick={() => move(selected, selected+1)}>Move later</button>
        <button type="button" disabled={cuts.length === maxCuts} onClick={() =>
          change([...cuts.slice(0,selected+1), cut, ...cuts.slice(selected+1)], selected+1)}>Duplicate</button>
        <button type="button" disabled={cuts.length === 1} onClick={() =>
          change(cuts.filter((_, i) => i !== selected), Math.min(selected, cuts.length-2))}>Remove clip</button>
      </div>
      <div className="timeline-monitor">
        <Player key={source.url} ref={el => { player.current = el; }} controls playsInline preload="metadata" src={source.url}
          aria-label="Source preview" onPlay={e => {
            const el = e.currentTarget;
            if (el.currentTime < cut.start || el.currentTime >= cut.end) el.currentTime = cut.start;
            el.playbackRate = cut.speed;
          }} onTimeUpdate={e => {
            const el = e.currentTarget;
            if (!el.paused && el.currentTime >= cut.end) { el.pause(); el.currentTime = cut.end; }
            setPosition(time(el.currentTime));
          }} />
      </div>
      <div className="wave-cut">
        <Wave key={source.url} source={source} />
        <div style={{left:cut.start/source.duration*100+"%", right:(1-cut.end/source.duration)*100+"%"}} />
        <i style={{left: position/source.duration*100+"%"}} />
        <input aria-label="Playhead" type="range" step={.001} min={0} max={source.duration} value={position}
          aria-valuetext={clock(position)} onChange={e => seek(e.target.valueAsNumber)} />
      </div>
      <div className="cut-buttons">
        <output>{clock(position)} / {clock(source.duration)}</output>
        <button type="button" disabled={position > cut.end-minCut} onClick={() => patch({ start: position })}>Set start</button>
        <button type="button" disabled={position < cut.start+minCut} onClick={() => patch({ end: position })}>Set end</button>
        <button type="button" disabled={!splitOK} onClick={() => {
          const next = [...cuts]; next.splice(selected, 1, ...splitCut(cut, position)); change(next, selected+1);
        }}>Split at playhead</button>
        <button type="button" onClick={startPreview}>Play selection</button>
      </div>
      <small>Seek on the track to trim or split. Each clip has its own settings. Audio effects and subtitles are applied on export.</small>
      <div className="cut-settings">
        <TimeField label="Start (s)" value={cut.start} min={0} max={cut.end-minCut} update={start => patch({start})} />
        <TimeField label="End (s)" value={cut.end} min={cut.start+minCut} max={source.duration} update={end => patch({end})} />
        <label>Speed<select value={cut.speed} onChange={e => patch({speed:Number(e.target.value)})}>
          {[.5,.75,1,1.25,1.5,1.75,2].map(n => <option key={n} value={n}>{n}×</option>)}
        </select></label>
        <TimeField label="Fade in (s)" value={cut.fadeIn} min={0} max={maxFade} update={fadeIn => patch({fadeIn})} />
        <TimeField label="Fade out (s)" value={cut.fadeOut} min={0} max={maxFade} update={fadeOut => patch({fadeOut})} />
      </div>
      <div className="cut-buttons">
        <label><input type="checkbox" checked={cut.denoise} onChange={e => patch({denoise:e.target.checked})} /> Reduce noise</label>
        <label><input type="checkbox" checked={cut.normalize} onChange={e => patch({normalize:e.target.checked})} /> Normalize loudness</label>
      </div>
      {video && <label className="cut-subtitle">Subtitle for this clip
        <input type="text" value={cut.subtitle} maxLength={180} placeholder="Split the clip to add timed subtitles"
          onChange={e => patch({subtitle:e.target.value})} /></label>}
      <div className="cut-buttons">
        <label>Export as <select aria-label="Export as" value={separate ? "separate" : "merged"}
          onChange={e => setSeparate(e.target.value === "separate")}>
          <option value="merged">One merged file</option><option value="separate">Separate clips</option>
        </select></label>
        <button className="primary" type="button" disabled={total > 600} onClick={() => void render()}>
          Export {video ? "MP4" : "WAV"}</button>
      </div>
      <small>{video ? "Longest side up to 1280 px · 30 fps" : "44.1 kHz stereo"} · Up to 12 clips and 10 minutes total</small>
    </fieldset>
    {total > 600 && <p role="alert">Trim the timeline to ten minutes or less.</p>}
    {status && <div className="cut-buttons"><span role="status">{status}</span>
      {busy && <button type="button" onClick={() => active.current?.abort()}>Cancel export</button>}
    </div>}
    {error && <p role="alert">{error}</p>}
  </div>;
}

function TimeField({label, value, min, max, update}: {
  label:string; value:number; min:number; max:number; update:(value:number)=>void;
}) {
  return <label>{label}<input key={value} type="number" step={.001} min={time(min)} max={time(max)} defaultValue={value}
    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
    onBlur={e => {
      const next = e.currentTarget.valueAsNumber;
      if (Number.isFinite(next) && next !== value) update(Math.max(time(min), Math.min(time(max), time(next))));
      e.currentTarget.value = String(value);
    }} /></label>;
}
