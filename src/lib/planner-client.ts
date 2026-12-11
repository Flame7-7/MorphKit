import { parsePlan } from "./workflow";
import type { PlannerPreparation, PlannerProgress, PlannerReply, PlannerRequest } from "./local-planner";

let worker: Worker | undefined;
let serial = 0;
let unavailable: string | undefined;
type Request = { prompt: string } | { instruction: string; input: string } | { prepare: PlannerPreparation };
type Result = Extract<PlannerReply, { type: "result" | "generated" | "ready" }>;

export function resetLocalPlanner() {
  unavailable = undefined;
}

function requestFromWorker(request: Request, signal: AbortSignal, onProgress: (report: PlannerProgress) => void) {
  signal.throwIfAborted();
  if (unavailable) return Promise.reject(new Error(unavailable));
  worker ??= new Worker(new URL("./local-planner.worker.ts", import.meta.url), { name: "morphkit-local-planner" });
  const channel = worker;
  const id = ++serial;

  return new Promise<Result>((resolve, reject) => {
    let timeout: ReturnType<typeof setTimeout>;
    function cleanup() {
      clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
      channel.removeEventListener("message", receive);
      channel.removeEventListener("error", fail);
    }
    function abort() {
      cleanup();
      if ("prepare" in request) {
        channel.terminate();
        if (worker === channel) worker = undefined;
      } else channel.postMessage({ cancel: id });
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
      } else resolve(reply);
    }
    channel.addEventListener("message", receive);
    channel.addEventListener("error", fail);
    signal.addEventListener("abort", abort, { once: true });
    timeout = setTimeout(fail, "prepare" in request ? 900_000 : 240_000);
    try { channel.postMessage({ ...request, id } satisfies PlannerRequest); } catch { fail(); }
  });
}

export async function prepareLocalPlanner(mode: PlannerPreparation, signal: AbortSignal,
  onProgress: (report: PlannerProgress) => void) {
  resetLocalPlanner();
  const result = await requestFromWorker({ prepare: mode }, signal, onProgress);
  if (result.type !== "ready") throw new Error("The browser model is unavailable.");
}

export async function planLocally(prompt: string, signal: AbortSignal, onProgress: (report: PlannerProgress) => void) {
  const result = await requestFromWorker({ prompt }, signal, onProgress);
  if (result.type !== "result") throw new Error("The local model did not return a plan.");
  return parsePlan(result.plan);
}

export async function transformLocally(instruction: string, input: string, signal: AbortSignal,
  onProgress: (report: PlannerProgress) => void) {
  const result = await requestFromWorker({ instruction, input }, signal, onProgress);
  if (result.type !== "generated") throw new Error("The local model did not return text.");
  return result.text;
}
