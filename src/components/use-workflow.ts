"use client";

import { useEffect, useRef, useState } from "react";
import type { ToolData, ToolResult } from "@/lib/runner";
import { transformLocally } from "@/lib/planner-client";
import { accepts, kindLabels, toolDetails } from "@/lib/tools";
import { parsePlan, type Plan } from "@/lib/workflow";

type WorkerReply =
  | { type: "progress"; index: number }
  | { type: "artifact"; artifact: ToolResult }
  | { type: "result"; result: ToolResult }
  | { type: "error"; message: string };

export function useWorkflow() {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [toolProgress, setToolProgress] = useState<{ progress: number; text: string }>();
  const [result, setResult] = useState<ToolResult>();
  const [comparison, setComparison] = useState<File>();
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const worker = useRef<Worker | null>(null);
  const runAbort = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const runningRef = useRef(false);
  const start = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      worker.current?.terminate();
      runAbort.current?.abort();
    };
  }, []);

  function clearResult() {
    setResult(undefined);
    setComparison(undefined);
    setError("");
  }

  function finish(value?: ToolResult, reason?: string) {
    worker.current?.terminate();
    worker.current = null;
    runningRef.current = false;
    if (!mounted.current) return;
    setResult(value);
    if (value) setSeconds((performance.now() - start.current) / 1000);
    setError(reason ?? "");
    setRunning(false);
    setToolProgress(undefined);
    runAbort.current = null;
  }

  function rememberArtifact(data: ToolResult) {
    if (mounted.current && data.kind === "images") setComparison(data.files[0]);
  }

  async function run(value: Plan, draft?: ToolData) {
    if (runningRef.current) return;
    clearResult();
    let plan: Plan;
    const input = toolDetails(value.steps[0].tool).input;
    const files = draft && "files" in draft ? draft.files : [];
    try {
      plan = parsePlan(value);
      if (input === "text" && (draft?.kind !== "text" || !draft.text.length)) throw new Error("Enter text before running this workflow.");
      if (input !== "none" && input !== "text" && input !== "textPair" && !files.length) throw new Error("Choose at least one file before running this workflow.");
      if (input !== "none" && (!draft || !accepts(input, draft.kind))) throw new Error("Add " + kindLabels[input] + " before running this workflow.");
    } catch (validation) {
      setError(validation instanceof Error ? validation.message : "Check the workflow settings.");
      return;
    }

    const data: ToolData = input === "none" ? { kind: input } : draft!;
    start.current = performance.now();
    runningRef.current = true;
    setRunning(true);
    setProgress(0);
    const controller = new AbortController();
    runAbort.current = controller;
    const runInPage = async () => {
      try {
        const { runWorkflow } = await import("@/lib/runner");
        const output = await runWorkflow(plan, data, (step) => { if (mounted.current) setProgress(step); }, rememberArtifact, {
          signal: controller.signal, generateText: transformLocally,
          onProgress: (report) => { if (mounted.current) setToolProgress(report); },
        });
        finish(output);
      } catch (failure) {
        finish(undefined, failure instanceof Error ? failure.message : "The workflow could not finish.");
      }
    };
    const onPage = plan.steps.some(({ tool }) => toolDetails(tool).execution === "page");
    if (onPage || typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") {
      await runInPage();
      return;
    }

    try {
      const background = new Worker(new URL("../lib/workflow.worker.ts", import.meta.url));
      worker.current = background;
      background.onmessage = (event: MessageEvent<WorkerReply>) => {
        const reply = event.data;
        if (reply.type === "progress") setProgress(reply.index);
        else if (reply.type === "artifact") rememberArtifact(reply.artifact);
        else if (reply.type === "result") finish(reply.result);
        else if (reply.type === "error") finish(undefined, reply.message);
      };
      background.onerror = () => {
        background.terminate();
        worker.current = null;
        void runInPage();
      };
      background.postMessage({ plan, data });
    } catch {
      worker.current?.terminate();
      worker.current = null;
      await runInPage();
    }
  }

  return { run, running, progress, toolProgress, result, comparison, seconds, error, clearResult };
}
