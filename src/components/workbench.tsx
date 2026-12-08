"use client";

import {
  Archive, ArrowDown, ArrowUp, Check, ChevronRight, Clipboard, Download,
  File, FilePlus2, Play, Plus, UploadCloud, X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useEffectEvent, useId, useRef, useState, type DragEvent } from "react";
import type { ToolData, ToolResult } from "@/lib/runner";
import { transformLocally } from "@/lib/planner-client";
import { splitTextPair } from "@/tools/types";
import { accepts, acceptsFiles, kindLabels, toolDetails, toolIds, type ToolId } from "@/lib/tools";
import { MAX_BYTES, MAX_FILES, MAX_STEPS, MAX_TEXT, parsePlan, type Plan, type Source, type Step } from "@/lib/workflow";
import { Comparison, FileThumbnail, MediaPreview } from "./media-preview";
import { ToolIcon } from "./icons";

type WorkerReply =
  | { type: "progress"; index: number }
  | { type: "artifact"; artifact: ToolResult }
  | { type: "result"; result: ToolResult }
  | { type: "error"; message: string };

function fileSize(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KiB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MiB";
}

function savedPercent(before: File[], after: File[]) {
  const beforeBytes = before.reduce((sum, file) => sum + file.size, 0);
  const afterBytes = after.reduce((sum, file) => sum + file.size, 0);
  return beforeBytes && afterBytes < beforeBytes ? Math.round((1 - afterBytes / beforeBytes) * 100) : 0;
}

function FileExport({ file, preview }: { file: File; preview: boolean }) {
  const link = useRef<HTMLAnchorElement>(null);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    link.current?.setAttribute("href", url);
    image.current?.setAttribute("src", url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return <div className="file-export">
    {/* Image previews use local object URLs that never pass through Next’s image service. */}
    {preview && <img ref={image} alt={file.name} />}
    <a ref={link} download={file.name} className="download-link">
      <span><Download size={17} aria-hidden="true" /> {file.name}</span><small>{fileSize(file.size)}</small>
    </a>
  </div>;
}

export function Workbench({ initial, source, draft, onDraftChange, blocked, autoRun, onPinPlan }: {
  initial: Plan;
  source: Source;
  draft?: ToolData;
  onDraftChange: (data: ToolData) => void;
  blocked: boolean;
  autoRun: boolean;
  onPinPlan: () => void;
}) {
  const [steps, setSteps] = useState(initial.steps);
  const [extraStep, setExtraStep] = useState<ToolId | "">("");
  const [dragging, setDragging] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [toolProgress, setToolProgress] = useState<{ progress: number; text: string }>();
  const [result, setResult] = useState<ToolResult>();
  const [comparison, setComparison] = useState<File>();
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [zipping, setZipping] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const compare = useRef<HTMLDivElement>(null);
  const worker = useRef<Worker | null>(null);
  const runAbort = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const runningRef = useRef(false);
  const inputId = useId();
  const outputId = useId();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      worker.current?.terminate();
      runAbort.current?.abort();
    };
  }, []);

  const input = toolDetails(steps[0].tool).input;
  const ending = toolDetails(steps[steps.length - 1].tool).output;
  const compatible = toolIds.filter((id) => accepts(toolDetails(id).input, ending));
  const textInput = input === "text";
  const paired = input === "textPair";
  const pair = draft?.kind === "textPair" ? draft : { kind: "textPair" as const, first: "", second: "" };
  const needsFiles = input !== "text" && input !== "textPair" && input !== "none";
  const text = draft?.kind === "text" ? draft.text : "";
  const files = draft?.kind === input && "files" in draft ? draft.files : [];
  const singleTool = steps.length === 1 ? toolDetails(steps[0].tool) : undefined;
  const showSettings = !singleTool || Object.keys(singleTool.fields).length > 0;
  const saved = result && result.kind !== "text" ? savedPercent(files, result.files) : 0;
  const canDownloadZip = result && result.kind !== "text" &&
    !(result.files.length === 1 && result.files[0].type === "application/zip");

  function clearResult() {
    setResult(undefined);
    setComparison(undefined);
    setError("");
    setCopied(false);
  }

  function updateSteps(next: Step[]) {
    onPinPlan();
    setSteps(next);
    setExtraStep("");
    clearResult();
  }

  function changeOption(index: number, field: string, value: string | number) {
    updateSteps(steps.map((step, position) => position === index ?
      { ...step, options: { ...step.options, [field]: value } } : step));
  }

  function rememberArtifact(data: ToolData) {
    if (mounted.current && input === "images" && data.kind === "images") setComparison(data.files[0]);
  }

  function setFiles(next: File[]) {
    if (input !== "text" && input !== "textPair" && input !== "none") onDraftChange({ kind: input, files: next });
  }

  function addFiles(added: File[]) {
    if (blocked || runningRef.current || !added.length) return;
    clearResult();
    const next = [...files, ...added];
    const media = input === "audio" || input === "video";
    if (next.length > (media ? 4 : MAX_FILES) || next.reduce((total, file) => total + file.size, 0) > (media ? 48 * 1024 * 1024 : MAX_BYTES)) {
      setError(media ? "Choose up to four media files with a total size of 48 MiB." : "Choose up to 24 files with a total size of 60 MiB.");
      return;
    }
    setFiles(next);
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  }

  function reorderFile(index: number, direction: -1 | 1) {
    const moved = [...files];
    [moved[index], moved[index + direction]] = [moved[index + direction], moved[index]];
    setFiles(moved);
    clearResult();
  }

  function finish(value?: ToolResult, reason?: string) {
    worker.current?.terminate();
    worker.current = null;
    runningRef.current = false;
    if (!mounted.current) return;
    setResult(value);
    setError(reason ?? "");
    setRunning(false);
    setToolProgress(undefined);
    runAbort.current = null;
  }

  async function run() {
    if (blocked || runningRef.current) return;
    clearResult();
    let plan: Plan;
    try {
      plan = parsePlan({ steps });
      if (textInput && !text.length) throw new Error("Enter text before running this workflow.");
      if (needsFiles && !files.length) throw new Error("Choose at least one file before running this workflow.");
    } catch (validation) {
      setError(validation instanceof Error ? validation.message : "Check the workflow settings.");
      return;
    }

    const data: ToolData = input === "text" ? { kind: input, text } : input === "textPair" ? pair : input === "none" ? { kind: input } : { kind: input, files };
    onPinPlan();
    runningRef.current = true;
    setRunning(true);
    setProgress(0);
    const controller = new AbortController();
    runAbort.current = controller;
    const runInPage = async () => {
      try {
        const { runWorkflow } = await import("@/lib/runner");
        const value = await runWorkflow(plan, data, (step) => { if (mounted.current) setProgress(step); }, rememberArtifact, {
          signal: controller.signal, generateText: transformLocally,
          onProgress: (report) => { if (mounted.current) setToolProgress(report); },
        });
        finish(value);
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

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setError("Clipboard access failed. Select the result to copy it manually.");
    }
  }

  async function downloadZip(outputs: File[]) {
    setZipping(true);
    setError("");
    try {
      const { createZip } = await import("@/lib/file-tools");
      const zip = await createZip(outputs);
      const url = URL.createObjectURL(zip);
      const link = document.createElement("a");
      link.href = url;
      link.download = zip.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t create a ZIP.");
    } finally {
      setZipping(false);
    }
  }

  const runDemo = useEffectEvent(() => { void run(); });
  useEffect(() => {
    if (autoRun) runDemo();
  }, [autoRun]);

  useEffect(() => {
    if (autoRun && result && comparison) {
      compare.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }
  }, [autoRun, comparison, result]);

  const extend = steps.length < MAX_STEPS && <div className="add-step">
    <select aria-label="Choose a compatible step" value={extraStep} disabled={running || blocked}
      onChange={(event) => setExtraStep(event.target.value as ToolId | "")}>
      <option value="">Choose a step…</option>
      {compatible.map((id) => <option key={id} value={id}>{toolDetails(id).title}</option>)}
    </select>
    <button className="icon-button" type="button" aria-label="Add step" disabled={!extraStep || running || blocked}
      onClick={() => {
        if (!extraStep) return;
        const [next] = parsePlan({ steps: [{ tool: extraStep }] }).steps;
        updateSteps([...steps, next]);
      }}><Plus size={19} aria-hidden="true" /></button>
  </div>;

  return (
    <div className="workbench" data-layout={singleTool ? "single" : "chain"}>
      {(running || result) && <progress className="run-progress" value={result ? steps.length : progress + .2}
        max={steps.length} aria-label="Workflow progress" />}
      {steps.length > 1 && <ol className="pipeline" aria-label="Matched steps">
        <AnimatePresence initial={!reducedMotion}>
          {steps.map((step, index) => {
            const tool = toolDetails(step.tool);
            const done = Boolean(result) || running && index < progress;
            const current = running && index === progress;
            return <motion.li layout="position" key={step.tool + index} data-category={tool.category}
              data-step-state={done ? "done" : current ? "running" : "ready"} aria-current={current ? "step" : undefined}
              initial={reducedMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }} transition={{ opacity: { duration: reducedMotion ? 0 : .16, delay: reducedMotion ? 0 : index * .035 } }}>
              {done ? <Check size={14} aria-hidden="true" /> : <ToolIcon name={tool.icon} size={14} />}
              {tool.title}{done && <span className="sr-only"> complete</span>}
            </motion.li>;
          })}
        </AnimatePresence>
      </ol>}
      <div className="workbench-header">
        <h2 data-tool-heading tabIndex={-1}>{singleTool?.title ?? "Your workflow"}</h2>
        {source !== "manual" && <span className="source-label">{source}</span>}
      </div>
      {singleTool && <p className="tool-description">{singleTool.description}</p>}

      <div className="bench-grid">
        {showSettings && <div className="steps-panel">
          {!singleTool && <div className="panel-heading"><h3>Steps</h3><span>{steps.length} / {MAX_STEPS}</span></div>}
          <fieldset disabled={running || blocked} className="bench-fieldset">
            <legend className="sr-only">Workflow steps</legend>
            <ol className="steps">
              {steps.map((step, index) => {
                const tool = toolDetails(step.tool);
                return (
                  <li className="step" key={step.tool + "-" + index} data-category={tool.category}
                    aria-current={running && progress === index ? "step" : undefined}>
                    {!singleTool && <div className="step-header">
                      <span className="step-number">{index + 1}</span>
                      <strong>{tool.title}</strong>
                      <button type="button" className="icon-button" aria-label={"Remove step " + (index + 1)}
                        onClick={() => updateSteps(steps.filter((_, position) => position !== index))}><X size={16} /></button>
                    </div>}
                    {Object.entries(tool.fields).length > 0 && <div className="step-fields">{Object.entries(tool.fields).filter(([name]) =>
                      step.tool !== "imageResize" || (step.options.axis === "percent" ? name !== "width" : name !== "percent")).map(([name, field]) => (
                      <div className="setting" key={name}>
                      <label className="step-field">
                        <span>{name === "width" && step.options.axis === "height" ? "Height in pixels" : field.label}</span>
                        {field.type === "select" ?
                          <select value={step.options[name]} onChange={(event) => changeOption(index, name, event.target.value)}>
                            {field.values.map((value) => <option key={value} value={value}>{value}</option>)}
                          </select> :
                          <input type={field.type === "number" ? "number" : "text"} value={step.options[name] ?? ""}
                            min={field.type === "number" ? field.min : undefined}
                            max={field.type === "number" ? field.max : undefined}
                            maxLength={field.type === "text" ? field.max : undefined}
                            onChange={(event) => {
                              if (field.type === "number" && field.optional && !event.target.value) {
                                const options = { ...step.options };
                                delete options[name];
                                updateSteps(steps.map((current, position) => position === index ? { ...current, options } : current));
                              } else {
                                changeOption(index, name, field.type === "number" && event.target.value !== "" ?
                                  Number(event.target.value) : event.target.value);
                              }
                            }} />}
                      </label>
                      {field.type === "number" && (!field.optional || step.options[name] !== undefined || name === "percent") &&
                        <input className="setting-range" type="range" min={field.min} max={field.max}
                          aria-label={"Adjust " + field.label} value={Number(step.options[name] ?? field.default)}
                          onChange={(event) => changeOption(index, name, Number(event.target.value))} />}
                      </div>
                    ))}</div>}
                  </li>
                );
              })}
            </ol>
          </fieldset>
          {!singleTool && extend}
        </div>}
        <div className="input-panel">
          {input !== "none" && <div className="panel-heading"><h3>{paired ? "Inputs" : textInput ? "Input text" : "Input " + kindLabels[input]}</h3>
            <span>{textInput ? text.length.toLocaleString() + " chars" : paired ? "Paste a --- line to split the inputs" :
              files.length + (files.length === 1 ? " file" : " files")}</span>
          </div>}
          <fieldset disabled={running || blocked} className="bench-fieldset">
            <legend className="sr-only">Workflow input</legend>
            {textInput ? <>
              <label className="sr-only" htmlFor={inputId}>Input text</label>
              <textarea id={inputId} className="input-text" value={text} maxLength={MAX_TEXT}
                placeholder={steps[0].tool.startsWith("json") ? "Paste JSON here…" : "Paste or type text here…"} spellCheck={false}
                onChange={(event) => { onDraftChange({ kind: "text", text: event.target.value }); clearResult(); }} />
            </> : paired ? <div className="pair-fields">
              {(["first", "second"] as const).map((field) => <label key={field}>{field === "first" ? "First input" : "Second input"}
                <textarea className="input-text" value={pair[field]} maxLength={MAX_TEXT} onChange={(event) => {
                  onDraftChange(splitTextPair(event.target.value) ?? { ...pair, [field]: event.target.value });
                  clearResult();
                }} />
              </label>)}
            </div> : needsFiles ? <>
              <input ref={picker} className="sr-only" tabIndex={-1} type="file" aria-label="Select files" multiple
                accept={acceptsFiles[input]}
                onChange={(event) => {
                  addFiles(Array.from(event.target.files ?? []));
                  event.target.value = "";
                }} />
              <div className="drop-zone" data-dragging={dragging} onDragOver={(event) => {
                event.preventDefault();
                if (!running && !blocked) setDragging(true);
              }} onDragLeave={(event) => {
                if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false);
              }} onDrop={drop}>
                <UploadCloud size={27} strokeWidth={1.55} aria-hidden="true" />
                <strong>Drop {kindLabels[input]} here</strong>
                <span>{input === "video" || input === "audio" ? "Up to four files, 48 MiB total" :
                  (input === "images" ? "PNG, JPEG or WebP · " : "") + "Up to 24 files, 60 MiB total"}</span>
                <button className="secondary-button" type="button" onClick={() => picker.current?.click()}>
                  <FilePlus2 size={16} aria-hidden="true" /> Choose files
                </button>
              </div>
              {files.length > 0 && <ul className="file-list">
                {files.map((file, index) => <li key={file.name + ":" + file.lastModified + ":" + index}>
                  {input === "images" ? <FileThumbnail file={file} /> : <File size={16} aria-hidden="true" />}
                  <span className="file-name" title={file.name}>{file.name}</span>
                  <small>{fileSize(file.size)}</small>
                  <div className="file-actions">
                    {files.length > 1 && <>
                      <button className="icon-button" type="button" disabled={index === 0} aria-label={"Move " + file.name + " up"}
                        onClick={() => reorderFile(index, -1)}><ArrowUp size={15} /></button>
                      <button className="icon-button" type="button" disabled={index === files.length - 1} aria-label={"Move " + file.name + " down"}
                        onClick={() => reorderFile(index, 1)}><ArrowDown size={15} /></button>
                    </>}
                    <button className="icon-button" type="button" aria-label={"Remove " + file.name} onClick={() => {
                      setFiles(files.filter((_, position) => position !== index));
                      clearResult();
                    }}><X size={16} /></button>
                  </div>
                </li>)}
              </ul>}
              {(input === "video" || input === "audio") && files[0] && <MediaPreview key={files[0].name + files[0].lastModified}
                file={files[0]} kind={input} />}
            </> : null}
          </fieldset>
          <button className="run-button" type="button" data-running={running} disabled={running || blocked} onClick={() => void run()}>
            <Play size={16} aria-hidden="true" />{running ? "Running step " + (progress + 1) + " of " + steps.length + "…" :
              steps.length > 1 ? "Run workflow" : "Run tool"}<ChevronRight className="run-arrow" size={16} aria-hidden="true" />
          </button>
          {running && <span className="sr-only" role="status">Running step {progress + 1} of {steps.length}</span>}
          {running && toolProgress && <div className="planner-progress" role="status">
            <span>{toolProgress.progress < 1 ? toolProgress.text : "Generating on this device…"}</span>
            {toolProgress.progress < 1 && <progress max={1} value={toolProgress.progress} aria-label="AI model download" />}
          </div>}
          {error && <p className="notice error" role="alert">{error}</p>}
        </div>
      </div>
      {singleTool && extend}
      {result && <div className="result-panel">
        <div className="panel-heading">
          <h3><span className="result-check"><Check size={19} aria-hidden="true" /></span> Result</h3>
          {saved > 0 && <span className="saved-badge" aria-label={saved + "% smaller"}>−{saved}%</span>}
          {result.kind === "text" && <button className="secondary-button" type="button" onClick={() => void copy(result.text)}>
            <Clipboard size={16} aria-hidden="true" /> {copied ? "Copied" : "Copy result"}
          </button>}
        </div>
        <span className="sr-only" role="status">Workflow complete.</span>
        {result.kind === "text" ? <>
          <label className="sr-only" htmlFor={outputId}>Text result</label>
          <textarea className="input-text" id={outputId} readOnly value={result.text} />
        </> : <div className="file-exports">
          {result.files.map((file, index) => <FileExport key={file.name + index} file={file} preview={result.kind === "images"} />)}
        </div>}
        {canDownloadZip && <button className="secondary-button download-all" type="button" disabled={zipping}
          onClick={() => void downloadZip(result.files)}>
          <Archive size={17} aria-hidden="true" />{zipping ? "Creating ZIP…" : "Download all (ZIP)"}
        </button>}
        {(result.kind === "video" || result.kind === "audio") && result.files[0] &&
          <MediaPreview file={result.files[0]} kind={result.kind} />}
      </div>}
      {result && comparison && files[0] && <div ref={compare}><Comparison before={files[0]} after={comparison} /></div>}
    </div>
  );
}
