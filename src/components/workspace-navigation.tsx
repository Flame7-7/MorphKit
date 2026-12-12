"use client";

import { useEffect, useState } from "react";
import type { ToolId } from "@/lib/tools";
import { filesProcessed, fileTotalEvent } from "@/lib/file-total";
import { themeKey } from "@/lib/theme";

type Shortcut = { id: ToolId; title: string; count: number };
const storageKey = "morphkit-tool-usage";
const defaults: Shortcut[] = [
  { id: "imageResize", title: "Resize images", count: 0 },
  { id: "pdfEdit", title: "Edit PDF", count: 0 },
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
  const [section, setSection] = useState("Most used");
  useEffect(()=>{
    const update=()=>{try{
      const saved=localStorage.getItem("morphkit-home-list");
      if(saved&&["Most used","Recent","Favorites"].includes(saved))setSection(saved);
    }catch{/* Keep default. */}};
    update();window.addEventListener("studio-home",update);
    return ()=>window.removeEventListener("studio-home",update);
  },[]);
  const [saved, setSaved] = useState<Pick<Shortcut, "id" | "title">[]>([]);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (section === "Most used") return;
    let active = true;
    void Promise.all([import("./tool-history"), import("@/lib/tools")]).then(([history, tools]) => {
      if (!active) return;
      const ids = history.readToolList(section === "Recent" ? "recents" : "favorites");
      setSaved(ids.map(id => ({ id, title: tools.toolDetails(id).title })));
      setMessage(ids.length ? "" : section === "Recent" ? "Tools you open will appear here." : "Choose Save beside a tool in All tools to pin it here.");
    }).catch(() => { if (active) setMessage("Could not open your saved tools."); });
    return () => { active = false; };
  }, [section]);
  return <>
    <div className="shortcut-switch" role="group" aria-label="Your shortcuts">
      {["Most used", "Recent", "Favorites"].map(label =>
        <button type="button" key={label} aria-pressed={section === label} onClick={() => {
          if (label === section) return;
          setSection(label); setSaved([]); setMessage("Loading tools…");
        }}>{label}</button>)}
    </div>
    <nav className="most-used" aria-label={section + " tools"}>
      {(section === "Most used" ? shortcuts : saved).map(({ id, title }) =>
        <button key={id} type="button" onClick={() => onChoose(id)}>{title}<span aria-hidden="true" /></button>)}
      {section !== "Most used" && message && <p role="status">{message}</p>}
    </nav>
  </>;
}

export function WorkspaceIntro() {
  return <h1 className="workspace-intro">Your files, <span>in one sentence.</span></h1>;
}

function coffeeUrl() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_MORPHKIT_COFFEE_URL || "https://buymeacoffee.com/cornellia");
    if (url.protocol === "https:" && ["buymeacoffee.com", "www.buymeacoffee.com"].includes(url.hostname) &&
      /^\/[\w-]+\/?$/.test(url.pathname) && !url.username && !url.password && !url.port) return url.href;
  } catch { /* A deployment can omit its support URL. */ }
}

export function WorkspaceNavigation({ onBrowse, expanded, morph }: { onBrowse: () => void; expanded: boolean; morph?: ToolId }) {
  const coffee = coffeeUrl();
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const preference = matchMedia("(prefers-color-scheme: dark)");
    const update = () => {
      const theme = document.documentElement.dataset.theme;
      setDark(theme ? theme === "dark" : preference.matches);
    };
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  function toggleTheme() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    try { localStorage.setItem(themeKey, theme); } catch { /* Apply the theme for this page when storage is disabled. */ }
  }

  return <header className="workspace-header">
      <a className="workspace-brand" href="/" aria-label="MorphKit home">
        <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true" className="brand-glyph" data-morph={morph || undefined}>
          <rect width="40" height="40" rx="11" />
          <path key={morph ?? "idle"} d="M9 27 L9 13 L20 23 L31 13 L31 27" />
          <circle cx="20" cy="29" r="2" />
        </svg>MorphKit
      </a>
      <div className="workspace-actions">
        {coffee && <a className="coffee-link" href={coffee} target="_blank" rel="noopener noreferrer" aria-label="Buy me a coffee" title="Buy me a coffee">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 8h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 9h2a3 3 0 0 1 0 6h-2M6 5V3m4 2V2m4 3V3M2 22h17" />
          </svg><span>Buy me a coffee</span>
        </a>}
        <button type="button" className="theme-switch" aria-label="Dark mode" aria-pressed={dark}
          title={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={toggleTheme}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18v-1.5c0-.8-.45-1.4-1-1.9a5.5 5.5 0 1 1 8 0c-.55.5-1 1.1-1 1.9V18H9Zm1 3h4" />
            {!dark && <path d="M12 1v2M3.5 5l1.4 1.4M19.1 6.4 20.5 5M2 11h2m16 0h2" />}
          </svg>
        </button>
        <button type="button" className="all-tools" aria-expanded={expanded} aria-controls={expanded ? "command-tools-panel" : undefined}
          onClick={onBrowse}>All tools <kbd aria-hidden="true">/</kbd></button>
      </div>
    </header>;
}

export function WorkspaceFooter({ menu }: { menu?: React.ReactNode }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    function update() { setCount(filesProcessed()); }
    update();
    addEventListener(fileTotalEvent, update);
    addEventListener("storage", update);
    return () => { removeEventListener(fileTotalEvent, update); removeEventListener("storage", update); };
  }, []);
  return <footer className="workspace-footer">
    {menu}
    <a href="https://github.com/Flame7-7/MorphKit">GitHub</a>
    <a href="https://github.com/Flame7-7/MorphKit/blob/main/LICENSE">MIT license</a>
    <span>Files stay on this device. No uploads.</span>
    <span>Files processed on this device: {count}</span>
  </footer>;
}
