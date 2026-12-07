import { parsePlan, type Plan } from "./workflow";
import type { PlannerProgress, PlannerReply, PlannerRequest } from "./local-planner";

let worker: Worker | undefined;
let serial = 0;
let unavailable: string | undefined;

export function resetLocalPlanner() {
  unavailable = undefined;
}

export async function planLocally(prompt: string, signal: AbortSignal, onProgress: (report: PlannerProgress) => void) {
  signal.throwIfAborted();
  if (unavailable) throw new Error(unavailable);
  worker ??= new Worker(new URL("./local-planner.worker.ts", import.meta.url), { name: "morphkit-local-planner" });
  const channel = worker;
  const id = ++serial;

  return new Promise<Plan>((resolve, reject) => {
    let timeout: ReturnType<typeof setTimeout>;
    function cleanup() {
      clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
      channel.removeEventListener("message", receive);
      channel.removeEventListener("error", fail);
    }
    function abort() {
      cleanup();
      channel.postMessage({ cancel: id });
      reject(signal.reason);
    }
    function fail() {
      cleanup();
      unavailable = "The local AI worker is unavailable.";
      channel.terminate();
      if (worker === channel) worker = undefined;
      reject(new Error(unavailable));
    }
    function receive(event: MessageEvent<PlannerReply>) {
      const reply = event.data;
      if (reply.id !== id) return;
      if (reply.type === "progress") {
        onProgress(reply.report);
        return;
      }
      cleanup();
      if (reply.type === "error") {
        if (reply.unavailable) unavailable = reply.message;
        reject(new Error(reply.message));
        return;
      }
      try { resolve(parsePlan(reply.plan)); } catch (error) { reject(error); }
    }
    channel.addEventListener("message", receive);
    channel.addEventListener("error", fail);
    signal.addEventListener("abort", abort, { once: true });
    timeout = setTimeout(fail, 240_000);
    try { channel.postMessage({ id, prompt } satisfies PlannerRequest); } catch { fail(); }
  });
}
