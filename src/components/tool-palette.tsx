"use client";

import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { categories, toolDetails, toolIds, type Category, type ToolId } from "@/lib/tools";
import { readToolList, writeToolList } from "./tool-history";
import { legacyImageFormat } from "@/lib/image-convert-aliases";

const filters = ["All tools", ...categories] as const;
type Filter = Category | "All tools";

export function ToolPalette({ onClose, onChoose, recents, settings, initialCategory }: {
  onClose: () => void;
  onChoose: (id: ToolId) => void;
  recents: ToolId[];
  settings: ReactNode;
  initialCategory?: string;
}) {
  const [filter, setFilter] = useState<Filter>(() => categories.find((category) => category === initialCategory) ?? "All tools");
  const [search, setSearch] = useState("");
  const [favorites, setFavorites] = useState(() => readToolList("favorites"));
  useEffect(() => { writeToolList("favorites", favorites); }, [favorites]);
  const query = search.trim().toLowerCase();
  const visible = toolIds.filter((id) => {
    if (legacyImageFormat(id)) return false;
    const tool = toolDetails(id);
    return (filter === "All tools" || filter === tool.category) &&
      [tool.title, tool.category, tool.description, ...tool.aliases].some((value) => value.toLowerCase().includes(query));
  });
  const pinned = !query && filter === "All tools";
  const visibleFavorites = favorites.filter((id) => !legacyImageFormat(id));
  const shownRecents = recents.filter((id) => !favorites.includes(id) && !legacyImageFormat(id));
  const listed = pinned ? visible.filter((id) => !visibleFavorites.includes(id) && !shownRecents.includes(id)) : visible;
  const count = listed.length + (pinned ? visibleFavorites.length + shownRecents.length : 0);

  function group(title: string, ids: ToolId[]) {
    if (!ids.length) return null;
    return <section className="palette-group" key={title} aria-label={title === "Favorites" ? title : title + " tools"}>
      <h3>{title} <small>{ids.length}</small></h3>
      <ul>{ids.map((id) => {
        const tool = toolDetails(id);
        const starred = favorites.includes(id);
        const titleId = "palette-" + id;
        return <li key={id}>
          <button type="button" className="palette-tool" id={titleId} onClick={() => onChoose(id)}>
            {tool.title}{tool.beta && <> <small>Beta</small></>}
          </button>
          <button type="button" className="link-button palette-favorite" aria-label="Favorite" aria-describedby={titleId}
            aria-pressed={starred} onClick={() => {
              setFavorites((previous) => starred ? previous.filter((item) => item !== id) : [...previous, id]);
              requestAnimationFrame(() => {
                document.getElementById(titleId)?.parentElement?.querySelector<HTMLButtonElement>(".palette-favorite")?.focus();
              });
            }}>
            {starred ? "Saved" : "Save"}
          </button>
        </li>;
      })}</ul>
    </section>;
  }

  function navigate(event: KeyboardEvent<HTMLElement>) {
    if (!(event.target instanceof HTMLElement) || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    if (event.key === "Escape") { event.preventDefault(); onClose(); return; }
    const direction = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
    if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && event.target.closest(".palette-filters")) {
      const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(".palette-filters button"));
      const index = (tabs.findIndex((tab) => tab === event.target) + direction + tabs.length) % tabs.length;
      event.preventDefault();
      setFilter(filters[index]);
      tabs[index].focus();
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" && event.target.matches(".palette-search")) &&
      event.target.closest(".palette-search, .palette-filters, .palette-tool")) {
      const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(".palette-tool"));
      if (!buttons.length) return;
      event.preventDefault();
      if (event.key === "Enter") { if (event.target.matches(".palette-search")) buttons[0].click(); return; }
      const current = buttons.findIndex((button) => button === event.target);
      buttons[current < 0 ? (direction > 0 ? 0 : buttons.length - 1) :
        (current + direction + buttons.length) % buttons.length].focus();
    }
  }

  return <section className="tool-palette" aria-label="Tools" onKeyDown={navigate}>
    <input type="search" className="palette-search" autoFocus placeholder="Search tools" aria-label="Search tools"
      value={search} onChange={(event) => setSearch(event.target.value)} />
    <nav className="palette-filters" aria-label="Tool categories">
      {filters.map((name) => <button key={name} type="button" className="link-button" aria-pressed={filter === name}
        onClick={() => setFilter(name)}>{name}</button>)}
    </nav>
    {settings}
    <div className="palette-list">
      <p role="status" className="sr-only">{count} tools</p>
      {!count && <p>No tools match your search.</p>}
      {pinned && group("Recent", shownRecents)}
      {pinned && group("Favorites", visibleFavorites)}
      {categories.map((category) => group(category, listed.filter((id) => toolDetails(id).category === category)))}
    </div>
  </section>;
}
