"use client";

import { ArrowUpRight, Search, X } from "lucide-react";
import { useState, type RefObject } from "react";
import { categories, toolDetails, toolIds, type Category, type ToolId } from "@/lib/tools";
import { categoryIcons, ToolIcon } from "./icons";

type Filter = Category | "All tools";
const filters = ["All tools", ...categories] as const;
const extra = new Set<ToolId>(["sha256", "base64Encode", "base64Decode", "textUppercase", "textLowercase"]);

export function ToolPalette({ dialog, onChoose }: {
  dialog: RefObject<HTMLDialogElement | null>;
  onChoose: (id: ToolId) => void;
}) {
  const [filter, setFilter] = useState<Filter>("All tools");
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const visible = toolIds.filter((id) => {
    const tool = toolDetails(id);
    return (filter === "All tools" || filter === tool.category) &&
      (tool.title + " " + tool.description + " " + tool.category).toLowerCase().includes(query);
  });
  function listTool(id: ToolId) {
    const tool = toolDetails(id);
    return <button type="button" className="palette-tool" key={id} onClick={() => onChoose(id)}>
      <span className="tool-icon" data-category={tool.category}><ToolIcon name={tool.icon} size={18} /></span>
      <span><strong>{tool.title}</strong><small>{tool.description}</small></span>
      <ArrowUpRight size={15} aria-hidden="true" />
    </button>;
  }
  const more = visible.filter((id) => extra.has(id));
  return (
    <dialog className="tool-palette" aria-labelledby="palette-title" ref={dialog} onClose={() => {
      setFilter("All tools");
      setSearch("");
    }}>
      <div className="palette-heading">
        <h2 id="palette-title">Tools</h2>
        <button type="button" className="icon-button" aria-label="Close tools" onClick={() => dialog.current?.close()}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <label className="palette-search">
        <Search size={18} aria-hidden="true" />
        <input type="search" autoFocus placeholder="Search tools" aria-label="Search tools" value={search}
          onChange={(event) => setSearch(event.target.value)} />
      </label>
      <nav className="palette-filters" aria-label="Tool categories">
        {filters.map((name) => {
          const Icon = categoryIcons[name];
          return <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>
            <Icon size={15} aria-hidden="true" />{name}
          </button>;
        })}
      </nav>
      <div className="palette-list">
        {!visible.length && <p role="status">No tools match your search.</p>}
        {visible.filter((id) => !extra.has(id)).map(listTool)}
        {!!more.length && <details className="palette-more" open={query ? true : undefined}>
          <summary>More</summary>
          {more.map(listTool)}
        </details>}
      </div>
    </dialog>
  );
}
