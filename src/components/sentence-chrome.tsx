"use client";

import { useEffect, useState } from "react";
import { idleCommands, starterCommands } from "./starter-commands";

export function SentenceHeader({ total, browse }: { total: number; browse: () => void }) {
  return <header className="sentence-header">
    <a href="/">MorphKit</a>
    <button type="button" aria-haspopup="dialog" onClick={browse}>Browse {total} tools <span aria-hidden="true">/</span></button>
  </header>;
}

export function SentenceExamples({ choose, jev }: { choose: (prompt: string) => void; jev?: boolean }) {
  return <div className="sentence-examples">
    <nav aria-label="Example commands">
      {starterCommands.map(([label, prompt]) => <button type="button" className="quiet" key={label}
        onClick={() => choose(prompt)}>{label}</button>)}
    </nav>
    <p>{jev ? "Files and results stay in your browser. Submitted commands may use Jev." : "Everything runs in your browser. No uploads."}</p>
  </div>;
}

export function useIdleSentence(enabled: boolean) {
  const [example, setExample] = useState(idleCommands[0]);
  useEffect(() => {
    if (!enabled) return;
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
  }, [enabled]);
  return example;
}
