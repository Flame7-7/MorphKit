"use client";

import { openStudio } from "./studio-link";
import { useEffect, useEffectEvent, useState, type ComponentType } from "react";

export function useFilePaste(attach: (files: File[]) => void, enabled = true) {
  const receive = useEffectEvent(attach);
  useEffect(() => {
    if (!enabled) return;
    function paste(event: ClipboardEvent) {
      if (document.querySelector(".studio-shell[open]") || !event.clipboardData?.files.length || (event.target instanceof Element &&
        event.target.closest("input,textarea,select,[contenteditable]:not(.sentence-editor)"))) return;
      event.preventDefault();
      event.stopPropagation();
      receive(Array.from(event.clipboardData.files));
    }
    document.addEventListener("paste", paste, true);
    return () => document.removeEventListener("paste", paste, true);
  }, [enabled]);
}

export function IdlePreview({ attach }: { attach: (files: File[]) => void }) {
  const [Preview, setPreview] = useState<ComponentType>();
  const [hint, setHint] = useState(false);
  const [visible, setVisible] = useState(true);
  const [stopped, setStopped] = useState(false);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout>;
    let idle: number | undefined;
    let generation = 0;
    let active = true;
    const hintTimer = setTimeout(() => { if (active) setHint(true); }, 3000);
    function cancel() {
      generation++;
      clearTimeout(timer);
      if (idle !== undefined) window.cancelIdleCallback?.(idle);
    }
    function stop() { active = false; cancel(); setStopped(true); }
    if (document.activeElement?.matches(".sentence-editor")) stop();
    function refresh() {
      cancel();
      const allowed = !document.hidden && !motion.matches;
      setVisible(allowed);
      if (!active || !allowed) return;
      const current = generation;
      const load = () => void import("./idle-workflow").then(({ IdleWorkflow }) => {
        if (active && current === generation) setPreview(() => IdleWorkflow);
      }).catch(() => undefined);
      timer = setTimeout(() => {
        if (window.requestIdleCallback) idle = window.requestIdleCallback(load, { timeout: 1500 });
        else load();
      }, 5500);
    }
    const events = ["pointermove", "pointerdown", "keydown", "focusin", "touchstart"] as const;
    for (const event of events) window.addEventListener(event, stop, { capture: true, once: true });
    document.addEventListener("visibilitychange", refresh);
    motion.addEventListener("change", refresh);
    refresh();
    return () => {
      active = false; cancel(); clearTimeout(hintTimer);
      for (const event of events) window.removeEventListener(event, stop, true);
      document.removeEventListener("visibilitychange", refresh);
      motion.removeEventListener("change", refresh);
    };
  }, []);
  return <div className="idle-preview" onPointerMove={() => setStopped(true)}>
    <div className="idle-hint">
      <label className="pick-files">
        <input type="file" multiple className="sr-only" aria-label="Choose files" onChange={e => {
          attach(Array.from(e.target.files ?? [])); e.target.value = "";
        }} />
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 16V3m-5 5 5-5 5 5M3 14v5q0 2 2 2h14q2 0 2-2v-5" />
      </svg>Choose files</label><span>Drop or paste here</span>
      <button className="launch-studio" type="button" onClick={()=>openStudio()}>Open Studio <span aria-hidden="true">↗</span></button>
      {hint && !stopped && <span className="browse-hint">Press <kbd>/</kbd> to browse</span>}
    </div>
    {!stopped && visible && Preview && <Preview />}
  </div>;
}
