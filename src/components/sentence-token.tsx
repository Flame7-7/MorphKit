"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { displayValue, optionLabel, type FieldToken } from "./sentence-model";

export function SentenceToken({ token, onValue, disabled, close }: {
  token: FieldToken;
  onValue: (value: string | number | undefined) => void;
  disabled?: boolean;
  close?: () => void;
}) {
  const [draft, setDraft] = useState<string>();
  const [scrub, setScrub] = useState<number>();
  const button = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; x: number; start: number; value: number; moved: boolean }>(null);
  const cancel = useRef(false);
  const { field, value } = token;
  const number = field.type === "number" ? Number(value ?? field.default) : 0;
  const clamp = (next: number) => field.type === "number" ? Math.min(field.max, Math.max(field.min, Math.round(next))) : next;

  function commit() {
    if (cancel.current) { cancel.current = false; return; }
    if (draft === undefined) return;
    if (field.type === "text") onValue(draft);
    if (field.type === "number") {
      if (!draft && field.optional) onValue(undefined);
      else if (/^-?\d+$/.test(draft)) onValue(clamp(Number(draft)));
    }
    setDraft(undefined);
  }

  function exit(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    cancel.current = true;
    setDraft(undefined);
    requestAnimationFrame(() => {
      if (close) close();
      else button.current?.focus();
    });
  }

  const extraSpace = token.start === token.end;
  if (field.type === "select") {
    return <select className="sentence-token enum-token" aria-label={field.label} disabled={disabled}
      data-inferred={extraSpace || undefined} value={String(value ?? field.default)}
      onKeyDown={(event) => { if (event.key === "Escape" && close) exit(event); }}
      onChange={(event) => onValue(event.target.value)}>
      {field.values.map((option) => <option key={option} value={option}>{optionLabel(option)}</option>)}
    </select>;
  }

  if (draft !== undefined) return <input className="sentence-token token-input" aria-label={field.label}
    type={field.type === "number" ? "number" : "text"}
    min={field.type === "number" ? field.min : undefined} max={field.type === "number" ? field.max : undefined}
    maxLength={field.type === "text" ? field.max : undefined} value={draft} autoFocus
    onFocus={(event) => event.currentTarget.select()}
    onChange={(event) => setDraft(event.target.value)} onBlur={commit}
    onKeyDown={(event) => {
      if (event.key === "Escape") { exit(event); return; }
      if (event.key === "Enter" && !event.nativeEvent.isComposing) {
        event.preventDefault();
        commit();
        requestAnimationFrame(() => button.current?.focus());
      }
    }} />;

  return <button ref={button} className="sentence-token" type="button" disabled={disabled} aria-label={field.label}
    aria-description={displayValue({ ...token, value: scrub ?? value })}
    data-number={field.type === "number" || undefined} data-inferred={extraSpace || undefined}
    onClick={() => {
      if (drag.current?.moved) { drag.current = null; return; }
      cancel.current = false;
      setDraft(value === undefined ? "" : String(value));
    }}
    onKeyDown={(event) => {
      if (event.key === "Escape" && close) { exit(event); return; }
      if (field.type !== "number") return;
      const direction = ["ArrowRight", "ArrowUp", "+"].includes(event.key) ? 1
        : ["ArrowLeft", "ArrowDown", "-"].includes(event.key) ? -1 : 0;
      if (!direction) return;
      event.preventDefault();
      onValue(clamp(number + direction * (event.shiftKey ? 10 : 1)));
    }}
    onPointerDown={(event) => {
      if (field.type !== "number" || event.button !== 0) return;
      drag.current = { id: event.pointerId, x: event.clientX, start: number, value: number, moved: false };
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={(event) => {
      const current = drag.current;
      if (!current || current.id !== event.pointerId) return;
      const distance = event.clientX - current.x;
      if (Math.abs(distance) < 5 && !current.moved) return;
      current.moved = true;
      current.value = clamp(current.start + Math.trunc(distance / 4) * (event.shiftKey ? 10 : 1));
      setScrub(current.value);
    }}
    onPointerUp={() => {
      if (drag.current?.moved) onValue(drag.current.value);
      else drag.current = null;
      setScrub(undefined);
    }}
    onPointerCancel={() => { drag.current = null; setScrub(undefined); }}>
    {displayValue({ ...token, value: scrub ?? value })}
  </button>;
}
