import { hasTool } from "@/lib/workflow";
import type { ToolId } from "@/lib/tools";

const key = "morphkit-corrections-v1";
const normalize = (clause: string) => clause.trim().toLowerCase().replace(/\s+/g, " ");
type Correction = { clause: string; tool: ToolId };

function read(): Correction[] {
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(rows) ? rows.filter((row): row is Correction =>
      typeof row?.clause === "string" && typeof row?.tool === "string" && hasTool(row.tool)) : [];
  } catch { return []; }
}

export const correctedTool = (clause: string) => read().find((row) => row.clause === normalize(clause))?.tool;

export function rememberCorrection(clause: string, tool: ToolId) {
  const normalized = normalize(clause);
  if (!normalized) return;
  try {
    localStorage.setItem(key, JSON.stringify([{ clause: normalized, tool }, ...read().filter((row) => row.clause !== normalized)].slice(0, 200)));
  } catch { /* The command still works when storage is unavailable. */ }
}

export function exportCorrections() {
  const rows = read().map(({ clause, tool }) => ({ prompt: clause, expected: [tool] }));
  const url = URL.createObjectURL(new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "morphkit-corrections.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
