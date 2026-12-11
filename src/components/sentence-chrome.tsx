"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { idleCommands, starterCommands } from "./starter-commands";

export function SentenceHeader({ total, browse }: { total: number; browse: () => void }) {
  return <header className="sentence-header">
    <a className="wordmark" href="/" aria-label="MorphKit"><img src="/icon.svg" width="30" height="30" alt="" />MorphKit</a>
    <button type="button" aria-haspopup="dialog" onClick={browse}>Browse {total} tools <kbd aria-hidden="true">/</kbd></button>
  </header>;
}

export function IdleSentence({ value }: { value: string }) {
  return <span className="idle-sentence" aria-hidden="true">{value}<span className="idle-caret" /></span>;
}

export function MorphCard({ children, mode = "idle" }: { children: ReactNode; mode?: string }) {
  const content = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const body = content.current;
    const card = shell.current;
    if (!body || !card) return;
    const measure = () => { card.style.height = body.offsetHeight + "px"; };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    return () => observer.disconnect();
  }, []);
  return <div className="morph-card" ref={shell} data-mode={mode}><div ref={content} className="card-body">{children}</div></div>;
}

export function FileStarter({ choose }: { choose: (files: File[]) => void }) {
  const picker = useRef<HTMLInputElement>(null);
  return <><button className="attach-files" type="button" aria-label="Attach files" title="Attach files"
    onClick={() => picker.current?.click()}>+</button>
    <input hidden ref={picker} type="file" multiple aria-label="Attach files to a new command"
      onChange={(event) => { const files = Array.from(event.target.files ?? []); if (files.length) choose(files); event.target.value = ""; }} /></>;
}

export function WorkspaceFooter({ jev }: { jev?: boolean }) {
  return <footer className="workspace-footer"><span>{jev ? "Files stay local · Jev enabled" : "Everything runs in your browser. No uploads."}</span>
    <span><kbd>/</kbd> Tools <kbd>↵</kbd> Run</span></footer>;
}

export function SentenceExamples({ choose, preview }: {
  choose: (prompt: string) => void;
  preview: (prompt?: string) => void;
}) {
  return <div className="sentence-examples">
    <nav aria-label="Example commands" onMouseLeave={(event) => {
      const focused = document.activeElement;
      preview(focused instanceof HTMLButtonElement && event.currentTarget.contains(focused) ? focused.dataset.prompt : undefined);
    }}>
      {starterCommands.map(([label, prompt]) => <button type="button" key={label} aria-label={label}
        data-prompt={prompt} onMouseEnter={() => preview(prompt)} onFocus={() => preview(prompt)}
        onBlur={() => preview()} onClick={() => choose(prompt)}>
        {label}
      </button>)}
    </nav>
  </div>;
}

export function useIdleSentence(enabled: boolean) {
  const [example, setExample] = useState(idleCommands[0]);
  const [preview, setPreview] = useState<string>();
  useEffect(() => {
    if (!enabled || preview) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout>;
    let index = 0;
    let position = idleCommands[index].length;
    let deleting = true;

    function tick() {
      const sentence = idleCommands[index];
      position += deleting ? -1 : 1;
      setExample(sentence.slice(0, position));
      if (position === 0) {
        index = (index + 1) % idleCommands.length;
        deleting = false;
      }
      if (position === sentence.length && !deleting) {
        deleting = true;
        timer = setTimeout(tick, 2300);
      } else timer = setTimeout(tick, deleting ? 23 : 38);
    }

    function start() {
      clearTimeout(timer);
      index = 0;
      position = idleCommands[0].length;
      deleting = true;
      setExample(idleCommands[0]);
      if (!preference.matches) timer = setTimeout(tick, 2800);
    }
    start();
    preference.addEventListener("change", start);
    return () => { clearTimeout(timer); preference.removeEventListener("change", start); };
  }, [enabled, preview]);
  return { idle: preview ?? example, preview: setPreview };
}
