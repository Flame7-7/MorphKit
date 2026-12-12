"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { MAX_SOURCE } from "@/lib/studio-text";
import "./text-studio.css";

const Documents = lazy(() => import("./text-studio-documents"));
const Developer = lazy(() => import("./text-studio-developer"));
const Design = lazy(() => import("./text-studio-design"));
const Data = lazy(() => import("./text-studio-data"));

const modules = { documents: Documents, developer: Developer, design: Design, data: Data };
const labels = { documents: "Markdown", developer: "Code", design: "Design", data: "Spreadsheet" };

type StudioProps = { mode: keyof typeof modules; initialText: string; onResult: (files: File[]) => void };
export type Project = {
  source: string;
  change: (next: string) => void;
  settings: Record<string, string>;
  configure: (patch: Record<string, string>) => void;
  save: (name: string, text: string | Blob, type?: string) => void;
};

function Workbench({mode, initialText, onResult}: StudioProps) {
  const key = "morphkit:studio:v1:" + mode;
  const [source, change] = useState(initialText);
  const [settings, set] = useState<Record<string,string>>({});
  const [autosave, toggle] = useState(false);
  const [saved, exists] = useState(false);
  const [message, status] = useState("");
  const [version, bump] = useState(0);

  useEffect(() => {
    try { exists(localStorage.getItem(key) !== null); } catch { status("Draft storage unavailable."); }
  }, [key]);
  useEffect(() => {
    if (!autosave) return;
    try {
      localStorage.setItem(key, JSON.stringify({source, settings}));
      exists(true);
      status("Saved on this device.");
    } catch {
      toggle(false);
      status("Storage unavailable or full. Export your work to keep it.");
    }
  }, [autosave, key, settings, source]);

  function restore() {
    try {
      const draft: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (!draft || typeof draft !== "object" || !("source" in draft) || typeof draft.source !== "string" ||
        draft.source.length > MAX_SOURCE || !("settings" in draft) || !draft.settings || typeof draft.settings !== "object") throw new Error();
      const restored = Object.fromEntries(Object.entries(draft.settings).filter(
        (entry): entry is [string,string] => typeof entry[1] === "string" && entry[1].length <= MAX_SOURCE));
      change(draft.source);
      set(restored);
      bump(n => n + 1);
      status("Draft restored.");
    } catch { status("Could not read this draft."); }
  }
  function erase() {
    toggle(false);
    try { localStorage.removeItem(key); exists(false); status("Draft erased. Your current editor stays open."); }
    catch { status("Could not erase the saved draft."); }
  }

  const Editor = modules[mode];
  return <div className="text-bench">
    <Suspense fallback={<small role="status">Opening editor…</small>}>
      <Editor key={version} source={source} change={change} settings={settings} configure={patch => set(old => ({...old,...patch}))}
        save={(name, text, type = "text/plain;charset=utf-8") => onResult([new File([text],name,{type})])} />
    </Suspense>
    <div className="tb-row tb-draft">
      <label><input type="checkbox" checked={autosave} onChange={e => toggle(e.target.checked)} />
        Autosave {labels[mode]} draft on this device</label>
      {saved && !autosave && <button type="button" onClick={restore}>Restore draft</button>}
      {saved && <button type="button" onClick={erase}>Erase draft</button>}
      <small role="status">{saved && !autosave && !message ? "Enabling autosave replaces your saved draft." : message}</small>
    </div>
  </div>;
}

export default function TextStudio(props: StudioProps) {
  return props.initialText.length > MAX_SOURCE ? <p role="alert">Choose text up to 200,000 characters.</p>
    : <Workbench key={props.mode+props.initialText} {...props} />;
}
