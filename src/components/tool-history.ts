import { toolIds, type ToolId } from "@/lib/tools";

type Group = "recents" | "favorites";
const prefix = "morphkit-";

export function readToolList(group: Group): ToolId[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(prefix + group) ?? "[]") as unknown;
    if (Array.isArray(raw)) return [...new Set(raw.filter((value): value is ToolId =>
      typeof value === "string" && toolIds.includes(value as ToolId)))].slice(0, group === "recents" ? 8 : toolIds.length);
  } catch { /* The toolbox also works when browser storage is unavailable. */ }
  return [];
}

export function writeToolList(group: Group, ids: ToolId[]) {
  try { localStorage.setItem(prefix + group, JSON.stringify(ids)); }
  catch { /* Keep the current list in memory when storage is unavailable. */ }
}
