"use client";

import { useEffect, useRef, useState } from "react";
import type { ToolData, ToolResult } from "@/lib/runner";
import { transformLocally } from "@/lib/planner-client";
import { accepts, kindLabels, toolDetails } from "@/lib/tools";
import { parsePlan, type Plan } from "@/lib/workflow";
import { countFilesProcessed } from "@/lib/file-total";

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
  const [comparisons, setComparisons] = useState<File[]>([]);
  const [artifacts, setArtifacts] = useState<{ data: ToolResult; seconds: number }[]>([]);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const worker = useRef<Worker | null>(null);
  const runAbort = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const runningRef = useRef(false);
  const start = useRef(0);
  const stepStart = useRef(0);
  const inputFiles = useRef<File[]>([]);
  const countedFiles = useRef(new WeakSet<File>());

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      worker.current?.terminate();
      runAbort.current?.abort();
    };
  }, []);

  function clearResult() {
    runAbort.current?.abort();
    runAbort.current = null;
    worker.current?.terminate();
    worker.current = null;
    runningRef.current = false;
    setRunning(false);
    setToolProgress(undefined);
    setResult(undefined);
    setComparisons([]);
    setArtifacts([]);
    setError("");
  }

  function finish(value?: ToolResult, reason?: string) {
    worker.current?.terminate();
    worker.current = null;
    runningRef.current = false;
    if (!mounted.current) return;
    setResult(value);
    if (value) {
      setSeconds((performance.now() - start.current) / 1000);
      const completed = inputFiles.current.filter((file) => {
        if (countedFiles.current.has(file)) return false;
        countedFiles.current.add(file);
        return true;
      });
      countFilesProcessed(completed.length);
    }
    setError(reason ?? "");
    setRunning(false);
    setToolProgress(undefined);
    runAbort.current = null;
  }

  function rememberArtifact(data: ToolResult) {
    if (!mounted.current) return;
    const seconds = (performance.now() - stepStart.current) / 1000;
    setArtifacts((previous) => [...previous, { data, seconds }]);
    if (data.kind === "images") setComparisons(data.files);
  }

  function beginStep(index: number) {
    stepStart.current = performance.now();
    setProgress(index);
    setToolProgress(undefined);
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
    inputFiles.current = "files" in data ? data.files : [];
    start.current = performance.now();
    runningRef.current = true;
    setRunning(true);
    setProgress(0);
    const controller = new AbortController();
    runAbort.current = controller;
    const runInPage = async () => {
      try {
        const { runWorkflow } = await import("@/lib/runner");
        const output = await runWorkflow(plan, data, (step) => { if (!controller.signal.aborted && mounted.current) beginStep(step); },
          (artifact) => { if (!controller.signal.aborted) rememberArtifact(artifact); }, {
          signal: controller.signal, generateText: transformLocally,
          onProgress: (report) => { if (!controller.signal.aborted && mounted.current) setToolProgress(report); },
        });
        if (!controller.signal.aborted) finish(output);
      } catch (failure) {
        if (!controller.signal.aborted) finish(undefined, failure instanceof Error ? failure.message : "The workflow could not finish.");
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
        if (controller.signal.aborted) return;
        const reply = event.data;
        if (reply.type === "progress") beginStep(reply.index);
        else if (reply.type === "artifact") rememberArtifact(reply.artifact);
        else if (reply.type === "result") finish(reply.result);
        else if (reply.type === "error") finish(undefined, reply.message);
      };
      background.onerror = () => {
        if (controller.signal.aborted) return;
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

  return { run, running, progress, toolProgress, result, comparisons, artifacts, seconds, error, clearResult };
}
