"use client";

import { useEffect, useState } from "react";
import type { ToolId } from "@/lib/tools";

type Shortcut = { id: ToolId; title: string; count: number };
const storageKey = "morphkit-tool-usage";
const defaults: Shortcut[] = [
  { id: "imageResize", title: "Resize images", count: 0 },
  { id: "pdfMerge", title: "Merge PDFs", count: 0 },
  { id: "jsonFormat", title: "Format JSON", count: 0 },
  { id: "videoConvert", title: "Convert video", count: 0 },
];

function readUsage(): Shortcut[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (Array.isArray(data)) return data.filter((item): item is Shortcut =>
      item && typeof item.id === "string" && /^[a-zA-Z0-9]+$/.test(item.id) &&
      typeof item.title === "string" && item.title.length <= 100 && Number.isSafeInteger(item.count) && item.count > 0);
  } catch { /* Shortcuts are available without storage. */ }
  return [];
}

export function useMostUsed() {
  const [usage, setUsage] = useState<Shortcut[]>([]);
  useEffect(() => { setUsage(readUsage()); }, []);

  function record(id: ToolId, title: string) {
    const previous = usage.find((item) => item.id === id);
    const next = [{ id, title, count: (previous?.count ?? 0) + 1 }, ...usage.filter((item) => item.id !== id)];
    setUsage(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { /* Keep the current shortcuts in memory. */ }
  }

  const shortcuts = [...usage].sort((a, b) => b.count - a.count)
    .concat(defaults.filter(({ id }) => !usage.some((item) => item.id === id))).slice(0, 4);
  return { shortcuts, record };
}

export function MostUsed({ shortcuts, onChoose }: { shortcuts: Shortcut[]; onChoose: (id: ToolId) => void }) {
  return <nav className="most-used" aria-label="Most used tools">
    <span>Most used</span>
    {shortcuts.map(({ id, title }) => <button key={id} type="button" onClick={() => onChoose(id)}>{title}</button>)}
  </nav>;
}

function coffeeUrl() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_MORPHKIT_COFFEE_URL || "https://buymeacoffee.com/cornellia");
    if (url.protocol === "https:" && ["buymeacoffee.com", "www.buymeacoffee.com"].includes(url.hostname) &&
      /^\/[\w-]+\/?$/.test(url.pathname) && !url.username && !url.password && !url.port) return url.href;
  } catch { /* A deployment can omit its support URL. */ }
}

export function WorkspaceNavigation({ onBrowse, expanded }: { onBrowse: () => void; expanded: boolean }) {
  return <header className="workspace-header">
      <a className="workspace-brand" href="/" aria-label="MorphKit home">
        <img src="/icon.svg" width="28" height="28" alt="" />MorphKit
      </a>
      <button type="button" className="all-tools" aria-expanded={expanded} onClick={onBrowse}>All tools <span aria-hidden="true">/</span></button>
    </header>;
}

export function WorkspaceFooter({ menu }: { menu?: React.ReactNode }) {
  const coffee = coffeeUrl();
  return (coffee || menu) && <footer className="workspace-footer">
    {menu}
    {coffee && <a href={coffee} target="_blank" rel="noopener noreferrer">Buy me a coffee</a>}
  </footer>;
}
