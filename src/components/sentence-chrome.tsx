"use client";

import { useEffect, useState } from "react";
import { idleCommands, starterCommands } from "./starter-commands";

export function SentenceHeader({ total, browse }: { total: number; browse: () => void }) {
  return <header className="sentence-header">
    <a className="wordmark" href="/" aria-label="MorphKit">Morph<i>Kit</i></a>
    <button type="button" aria-haspopup="dialog" onClick={browse}>Browse {total} tools <kbd aria-hidden="true">/</kbd></button>
  </header>;
}

export function IdleSentence({ value }: { value: string }) {
  const parts = value.split(/(\b\d+(?:\s(?:px|spaces|degrees))?\b|\b(?:photos|PDFs?|files|video|images|WAV|GIF|JSON|ZIP|HEX|RGB)\b)/i);
  return <span className="idle-sentence" aria-hidden="true">{parts.map((part, i) => {
    if (i % 2) return <span key={i} className={/^\d/.test(part) ? "proof-number" : "proof-slot"}>{part}</span>;
    if (i) return part;
    const space = part.indexOf(" ");
    return space < 0 ? <i key={i}>{part}</i> : <span key={i}><i>{part.slice(0, space)}</i>{part.slice(space)}</span>;
  })}<span className="idle-caret" /></span>;
}

export function SentenceExamples({ choose, preview, jev }: {
  choose: (prompt: string) => void;
  preview: (prompt?: string) => void;
  jev?: boolean;
}) {
  return <div className="sentence-examples">
    <nav aria-label="Example commands" onMouseLeave={(event) => {
      const focused = document.activeElement;
      preview(focused instanceof HTMLButtonElement && event.currentTarget.contains(focused) ? focused.dataset.prompt : undefined);
    }}>
      {starterCommands.map(([label, prompt, detail]) => <button type="button" key={label} aria-label={label}
        data-prompt={prompt} onMouseEnter={() => preview(prompt)} onFocus={() => preview(prompt)}
        onBlur={() => preview()} onClick={() => choose(prompt)}>
        <span className="example-name">{label}</span><small>{detail}</small>
      </button>)}
    </nav>
    <p>{jev ? "Files and results stay in your browser. Submitted commands may use Jev." : "Everything runs in your browser. No uploads."}</p>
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
