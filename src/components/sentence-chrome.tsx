"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { idleCommands } from "./starter-commands";

export const commandPlaceholder = "What do you want to do?";

export function IdleSentence({ value }: { value: string }) {
  return <span className="idle-sentence" aria-hidden="true">{value}</span>;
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

export function useIdleSentence(enabled: boolean) {
  const [example, setExample] = useState(commandPlaceholder);
  useEffect(() => {
    if (!enabled) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout>;
    let index = 0;
    let position = 0;
    let deleting = false;

    function tick() {
      const sentence = idleCommands[index];
      position += deleting ? -1 : 1;
      setExample(sentence.slice(0, position) || commandPlaceholder);
      if (deleting && position === 0) {
        index = (index + 1) % idleCommands.length;
        deleting = false;
      }
      if (position === sentence.length && !deleting) {
        deleting = true;
        timer = setTimeout(tick, 3600);
      } else timer = setTimeout(tick, deleting ? 38 : 63);
    }

    function start() {
      clearTimeout(timer);
      index = 0;
      position = 0;
      deleting = false;
      setExample(commandPlaceholder);
      if (!preference.matches) timer = setTimeout(tick, 6200);
    }
    start();
    preference.addEventListener("change", start);
    return () => { clearTimeout(timer); preference.removeEventListener("change", start); };
  }, [enabled]);
  return enabled ? example : commandPlaceholder;
}
