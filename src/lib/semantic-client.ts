import type { Candidate } from "./intent";

let worker: Worker | undefined;
let serial = 0;
let loading: Promise<boolean> | undefined;
let ready = false;

function request(clauses?: string[], signal?: AbortSignal) {
  if (signal?.aborted) return Promise.reject(signal.reason);
  const channel = worker ??= new Worker(new URL("./semantic.worker.ts", import.meta.url), { name: "morphkit-semantic" });
  const id = ++serial;
  return new Promise<Candidate[][]>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timeout);
      channel.removeEventListener("message", receive);
      channel.removeEventListener("error", fail);
      signal?.removeEventListener("abort", fail);
    };
    function fail() { cleanup(); reject(new Error("Semantic search unavailable.")); }
    function receive({ data }: MessageEvent<{ id: number; rows?: Candidate[][]; error?: string }>) {
      if (data.id !== id) return;
      if (data.error) { fail(); return; }
      cleanup();
      resolve(data.rows ?? []);
    }
    const timeout = setTimeout(fail, clauses ? 8000 : 120000);
    channel.addEventListener("message", receive);
    channel.addEventListener("error", fail);
    signal?.addEventListener("abort", fail, { once: true });
    try { channel.postMessage({ id, clauses }); } catch { fail(); }
  });
}

export function warmSemantic() {
  try {if(localStorage.getItem("morphkit-search-off")==="1")return Promise.resolve(false);} catch {/* Storage is optional. */}
  return loading ??= Promise.resolve().then(() => request()).then(() => (ready = true), () => false);
}

export async function semanticCandidates(clauses: string[], signal: AbortSignal) {
  if (!ready) return;
  return request(clauses, signal).catch(() => undefined);
}
