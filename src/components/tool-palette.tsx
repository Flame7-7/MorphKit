"use client";

import { useEffect, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { categories, toolDetails, toolIds, type Category, type ToolId } from "@/lib/tools";
import { readToolList, writeToolList } from "./tool-history";

const filters = ["All tools", ...categories] as const;
type Filter = Category | "All tools";

export function ToolPalette({ dialog, onChoose, recents, settings }: {
  dialog: RefObject<HTMLDialogElement | null>;
  onChoose: (id: ToolId) => void;
  recents: ToolId[];
  settings: ReactNode;
}) {
  const [filter, setFilter] = useState<Filter>("All tools");
  const [search, setSearch] = useState("");
  const [favorites, setFavorites] = useState(() => readToolList("favorites"));
  useEffect(() => { writeToolList("favorites", favorites); }, [favorites]);
  const query = search.trim().toLowerCase();
  const visible = toolIds.filter((id) => {
    const tool = toolDetails(id);
    return (filter === "All tools" || filter === tool.category) &&
      [tool.title, tool.category, tool.description, ...tool.aliases].some((value) => value.toLowerCase().includes(query));
  });
  const pinned = !query && filter === "All tools";
  const shownRecents = recents.filter((id) => !favorites.includes(id));
  const listed = pinned ? visible.filter((id) => !favorites.includes(id) && !shownRecents.includes(id)) : visible;
  const count = listed.length + (pinned ? favorites.length + shownRecents.length : 0);

  function group(title: string, ids: ToolId[]) {
    if (!ids.length) return null;
    return <section className="palette-group" key={title} aria-label={title === "Favorites" ? title : title + " tools"}>
      <h3>{title} <small>{ids.length}</small></h3>
      <ul>{ids.map((id) => {
        const tool = toolDetails(id);
        const starred = favorites.includes(id);
        const titleId = "palette-" + id;
        return <li key={id}>
          <button type="button" className="palette-tool" id={titleId} onClick={() => onChoose(id)}>{tool.title}</button>
          <button type="button" className="link-button palette-favorite" aria-label="Favorite" aria-describedby={titleId}
            aria-pressed={starred} onClick={() => {
              setFavorites((previous) => starred ? previous.filter((item) => item !== id) : [...previous, id]);
              requestAnimationFrame(() => {
                if (dialog.current?.open) document.getElementById(titleId)?.parentElement?.querySelector<HTMLButtonElement>(".palette-favorite")?.focus();
              });
            }}>
            {starred ? "Saved" : "Save"}
          </button>
        </li>;
      })}</ul>
    </section>;
  }

  function navigate(event: KeyboardEvent<HTMLDialogElement>) {
    if (!(event.target instanceof HTMLElement) || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    const direction = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
    if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && event.target.closest(".palette-filters")) {
      const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(".palette-filters button"));
      const index = (tabs.findIndex((tab) => tab === event.target) + direction + tabs.length) % tabs.length;
      event.preventDefault();
      setFilter(filters[index]);
      tabs[index].focus();
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") &&
      event.target.closest(".palette-search, .palette-filters, .palette-tool")) {
      const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(".palette-tool"));
      if (!buttons.length) return;
      event.preventDefault();
      const current = buttons.findIndex((button) => button === event.target);
      buttons[current < 0 ? (direction > 0 ? 0 : buttons.length - 1) :
        (current + direction + buttons.length) % buttons.length].focus();
    }
  }

  return <dialog className="tool-palette" aria-labelledby="palette-title" ref={dialog} onKeyDown={navigate} onClose={() => {
    setFilter("All tools"); setSearch("");
  }}>
    <div className="palette-heading">
      <h2 id="palette-title">Tools</h2>
      <button type="button" onClick={() => dialog.current?.close()} aria-label="Close tools">Close</button>
    </div>
    <input type="search" className="palette-search" autoFocus placeholder="Search tools" aria-label="Search tools"
      value={search} onChange={(event) => setSearch(event.target.value)} />
    <nav className="palette-filters" aria-label="Tool categories">
      {filters.map((name) => <button key={name} type="button" className="link-button" aria-pressed={filter === name}
        onClick={() => setFilter(name)}>{name}</button>)}
    </nav>
    <div className="palette-list">
      <p role="status" className="sr-only">{count} tools</p>
      {!count && <p>No tools match your search.</p>}
      {pinned && group("Favorites", favorites)}
      {pinned && group("Recent", shownRecents)}
      {categories.map((category) => group(category, listed.filter((id) => toolDetails(id).category === category)))}
    </div>
    {settings}
  </dialog>;
}
