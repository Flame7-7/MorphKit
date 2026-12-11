"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PlannerPreparation } from "@/lib/local-planner";
import { prepareLocalPlanner } from "@/lib/planner-client";

const key = "morphkit-model-qwen2.5-1.5b-q4f16_1";
type State = "checking" | "offer" | "later" | "downloading" | "ready";

function persist(value: "later" | "ready") {
  try { localStorage.setItem(key, value); } catch { /* Consent lasts for this session. */ }
}

export function usePlannerDownload() {
  const [state, setState] = useState<State>("checking");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);

  const start = useCallback(async (mode: PlannerPreparation) => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setState(mode === "download" ? "downloading" : "checking");
    setProgress(0);
    setError("");
    try {
      await prepareLocalPlanner(mode, controller.signal, ({ progress }) => setProgress(Math.max(0, Math.min(1, progress))));
      if (controller.signal.aborted) return;
      persist("ready");
      setState("ready");
    } catch (failure) {
      if (controller.signal.aborted) return;
      setError(failure instanceof Error ? failure.message : "The browser model could not load.");
      setState("offer");
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, []);

  useEffect(() => {
    let choice: string | null = null;
    try { choice = localStorage.getItem(key); } catch { /* Start with the scoring parser. */ }
    if (choice === "ready") void start("cached");
    else setState(choice === "later" ? "later" : "offer");
    return () => {
      const controller = request.current;
      request.current = null;
      controller?.abort();
    };
  }, [start]);

  function decline() {
    request.current?.abort();
    request.current = null;
    persist("later");
    setError("");
    setState("later");
  }

  return { state, progress, error, start, decline, offer: () => setState("offer") };
}
