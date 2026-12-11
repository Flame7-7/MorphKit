"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { rankClause, stepFromClause } from "@/lib/intent";
import type { PlannerProgress } from "@/lib/local-planner";
import { planLocally, resetLocalPlanner } from "@/lib/planner-client";
import type { ToolData } from "@/lib/runner";
import { accepts, acceptsFiles, toolDetails, toolIds, type ToolId } from "@/lib/tools";
import { MAX_BYTES, MAX_FILES, MAX_PROMPT, MAX_STEPS, MAX_TEXT, parsePlan, type Plan, type Source } from "@/lib/workflow";
import { splitTextPair } from "@/tools/types";
import { commandSuggestions } from "./command-discovery";
import { FileThumbnail, MediaPreview } from "./media-preview";
import { Receipt } from "./receipt";
import { FileStarter, MorphCard, SentenceExamples, SentenceHeader, WorkspaceFooter, useIdleSentence } from "./sentence-chrome";
import { SentenceEditor, type SentenceHistory } from "./sentence-editor";
import { completedSentence, fileLabel, filesKind, fileStart, isFileKind, replaceValue, scoreSentence, sentenceNodes,
  starterPlan, starterSentence, type FieldToken } from "./sentence-model";
import { SentenceToken } from "./sentence-token";
import { readToolList, writeToolList } from "./tool-history";
import { ToolPalette } from "./tool-palette";
import { useWorkflow } from "./use-workflow";

type Match = { command: string; plan: Plan; source: Source };
type Notice = { text: string; error?: boolean };

function showTools(dialog: HTMLDialogElement | null) {
  if (dialog && !dialog.open) dialog.showModal();
  dialog?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
}

export function MorphKit({ initialTool, initialCommand = "", initialFiles, activate }: {
  initialTool?: ToolId;
  initialCommand?: string;
  initialFiles?: File[];
  activate?: "focus" | "tools";
}) {
  const initial = initialCommand || (initialTool ? starterSentence(initialTool) : "");
  const [prompt, setPrompt] = useState(initial);
  const [match, setMatch] = useState<Match | undefined>(() => initialTool && !initialCommand
    ? { command: initial.trim(), plan: starterPlan(initialTool), source: "manual" } : undefined);
  const [draft, setDraft] = useState<ToolData>();
  const [useAI, setUseAI] = useState(true);
  const [useJev, setUseJev] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [plannerProgress, setPlannerProgress] = useState<PlannerProgress>();
  const [notice, setNotice] = useState<Notice>();
  const [suggest, setSuggest] = useState(true);
  const [highlight, setHighlight] = useState(-1);
  const [recents, setRecents] = useState(() => readToolList("recents"));
  const [focused, setFocused] = useState(false);
  const [fileMenu, setFileMenu] = useState(false);
  const [proposing, setProposing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [extraStep, setExtraStep] = useState<ToolId | "">("");
  const editor = useRef<HTMLDivElement>(null);
  const history = useRef<SentenceHistory>(null);
  const picker = useRef<HTMLInputElement>(null);
  const palette = useRef<HTMLDialogElement>(null);
  const fileToken = useRef<HTMLButtonElement>(null);
  const pending = useRef<AbortController | null>(null);
  const proposed = useRef<AbortController | null>(null);
  const local = useRef<{ command: string; task: Promise<Plan | undefined>; abort: AbortController } | null>(null);
  const pinned = useRef(initialTool && !initialCommand ? initial.trim() : "");
  const query = prompt.trim();
  const active = match?.command === query ? match : undefined;
  const plan = active?.plan;
  const first = plan && toolDetails(plan.steps[0].tool);
  const fileKind = first && isFileKind(first.input) ? first.input : undefined;
  const files = draft && "files" in draft && fileKind && accepts(fileKind, draft.kind) ? draft.files : [];
  const now = useWorkflow();
  const { idle, preview } = useIdleSentence(!prompt && !focused);
  const nodes = useMemo(() => sentenceNodes(prompt, plan), [prompt, plan]);
  const dial = nodes.find((node): node is FieldToken => node.type === "field" && node.step === 0 &&
    node.field.type === "number" && (node.value !== undefined || !node.field.optional));
  const inputKind = draft?.kind;
  const busy = now.running || planning;
  const ending = plan && toolDetails(plan.steps[plan.steps.length - 1].tool).output;
  const canAppend = plan && plan.steps.length < MAX_STEPS;
  const alternatives = useMemo(() => {
    if (!query || !suggest || proposing || active?.source === "manual" || active?.source === "ai-local" || active?.source === "jev") return [];
    const ranks = rankClause(query, query, inputKind);
    if (plan && !(ranks.length > 1 && ranks[0].score < 65 && ranks[0].score - ranks[1].score <= 4)) return [];
    return [...new Set([...commandSuggestions(query).map(({ tool }) => tool), ...ranks.map(({ id }) => id)])]
      .slice(0, 3).map((id) => ({ id, sentence: starterSentence(id) }));
  }, [query, suggest, proposing, active?.source, plan, inputKind]);

  const updatePlannerProgress = useEffectEvent((report: PlannerProgress) => setPlannerProgress(report));
  useEffect(() => {
    if (!query || proposed.current || pinned.current === query) return;
    const abort = new AbortController();
    const timer = window.setTimeout(() => {
      // Project the validated scoring result while the browser model is still starting.
      try {
        const parsed = scoreSentence(query, inputKind);
        setMatch((prior) => prior?.command === query && prior.source !== "regex"
          ? prior : { command: query, plan: parsed, source: "regex" });
      } catch { /* The ambiguity links stay available while the user edits. */ }
      if (!useAI || query.length < 3) return;
      const task = planLocally(query, abort.signal, (report) => updatePlannerProgress(report)).catch(() => undefined);
      local.current = { command: query, task, abort };
      void task.then((result) => {
        if (abort.signal.aborted) return;
        if (result && pinned.current !== query && pending.current === null) setMatch({ command: query, plan: result, source: "ai-local" });
        setPlannerProgress(undefined);
      });
    }, 200);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [query, inputKind, useAI]);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.isComposing) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        palette.current?.close();
        editor.current?.focus();
      } else if (event.key === "/" && !event.altKey && !event.ctrlKey && !event.metaKey && !palette.current?.open) {
        const editable = event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]");
        if (editable && (event.target !== editor.current || editor.current.textContent)) return;
        event.preventDefault();
        showTools(palette.current);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("keydown", shortcut);
      pending.current?.abort();
      proposed.current?.abort();
      local.current?.abort.abort();
    };
  }, []);

  useEffect(() => { writeToolList("recents", recents); }, [recents]);

  function remember(id: ToolId) {
    setRecents((previous) => [id, ...previous.filter((item) => item !== id)].slice(0, 8));
  }

  function focusEditor() {
    const wasEditing = document.activeElement === editor.current;
    requestAnimationFrame(() => {
      if (!editor.current) return;
      if (wasEditing && document.activeElement !== editor.current) return;
      editor.current.focus();
      const selection = getSelection();
      selection?.selectAllChildren(editor.current);
      selection?.collapseToEnd();
    });
  }

  const cancelPlanning = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
    local.current?.abort.abort();
    local.current = null;
    setPlanning(false);
    setPlannerProgress(undefined);
  }, []);

  function setCommand(value: string) {
    cancelPlanning();
    proposed.current?.abort();
    proposed.current = null;
    pinned.current = "";
    setProposing(false);
    setSuggest(true);
    setHighlight(-1);
    setNotice(undefined);
    setExtraStep("");
    setFileMenu(false);
    setPrompt(value);
    now.clearResult();
  }

  function pin(command: string, updated: Plan, source: Source) {
    cancelPlanning();
    pinned.current = command.trim();
    setPrompt(command);
    setMatch({ command: command.trim(), plan: updated, source });
    setSuggest(false);
    setHighlight(-1);
    now.clearResult();
  }

  function chooseTool(id: ToolId) {
    if (now.running) return;
    setCommand("");
    pin(starterSentence(id), starterPlan(id), "manual");
    if (draft && !accepts(toolDetails(id).input, draft.kind)) setDraft(undefined);
    palette.current?.close();
    remember(id);
    focusEditor();
  }

  function chooseExample(example: string, input?: ToolData) {
    setCommand(example);
    try { pin(example, scoreSentence(example, input?.kind), "regex"); }
    catch { /* Leave the example editable and let the planner resolve it. */ }
    setDraft(input);
    focusEditor();
  }

  async function attach(added: File[]) {
    if (busy || !added.length) return;
    const kind = filesKind(added);
    let current = active;
    if (!current && query) {
      try { current = { command: query, plan: scoreSentence(query, kind), source: "regex" }; }
      catch { /* Propose a starter for the files instead. */ }
    }
    const expected = current && toolDetails(current.plan.steps[0].tool).input;
    const compatible = expected && isFileKind(expected) && accepts(expected, kind);
    const next = compatible ? [...files, ...added] : added;
    const size = next.reduce((total, file) => total + file.size, 0);
    const media = kind === "video" || kind === "audio";
    if (next.length > (media ? 4 : MAX_FILES) || size > (media ? 48 * 1024 * 1024 : MAX_BYTES)) {
      setNotice({ text: media ? "Use up to four media files and 48 MiB total." : "Use up to 24 files and 60 MiB total.", error: true });
      return;
    }
    const target = compatible && expected ? expected : kind;
    setDraft({ kind: target, files: next });
    setNotice(undefined);
    now.clearResult();
    if (compatible && current) {
      if (!active) pin(prompt, current.plan, current.source);
      return;
    }
    const { tool, prompt: sentence } = fileStart[kind];
    const nextPlan = parsePlan({ steps: [stepFromClause(tool, sentence)] });
    setCommand("");
    setProposing(true);
    const animation = new AbortController();
    proposed.current = animation;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (let i = 1; i <= sentence.length && !animation.signal.aborted; i++) {
        setPrompt(sentence.slice(0, i));
        await new Promise((resolve) => setTimeout(resolve, 22));
      }
    }
    if (animation.signal.aborted) return;
    proposed.current = null;
    setProposing(false);
    pin(sentence, nextPlan, "manual");
    focusEditor();
  }

  const start = useEffectEvent(() => {
    if (activate === "tools") showTools(palette.current);
    if (activate === "focus") editor.current?.focus();
    if (initialFiles?.length) void attach(initialFiles);
  });
  useEffect(() => { start(); }, []);

  function setFileList(next: File[]) {
    if (fileKind) setDraft({ kind: fileKind, files: next });
    now.clearResult();
  }

  function updateField(token: FieldToken, value: string | number | undefined) {
    if (!plan || !active || busy) return;
    const steps = plan.steps.map((step, index) => {
      if (index !== token.step) return step;
      const options = { ...step.options };
      if (value === undefined) delete options[token.name];
      else options[token.name] = value;
      return { ...step, options };
    });
    try {
      const validated = parsePlan({ steps });
      const replacement = replaceValue(token, value);
      if (token.value !== value) history.current?.checkpoint();
      pin(prompt.slice(0, token.start) + replacement + prompt.slice(token.end), validated, active.source);
      setNotice(undefined);
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Check this setting.", error: true });
    }
  }

  function appendStep() {
    if (!extraStep || !plan || !active) return;
    try {
      const extended = parsePlan({ steps: [...plan.steps, ...starterPlan(extraStep).steps] });
      pin(query + ", then " + starterSentence(extraStep).replace(/^./, (letter) => letter.toLowerCase()), extended, active.source);
      setExtraStep("");
      focusEditor();
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "This step is incompatible.", error: true });
    }
  }

  async function submit() {
    if (!query || busy || proposed.current || pending.current) return;
    setSuggest(false);
    setHighlight(-1);
    setNotice(undefined);
    const request = new AbortController();
    pending.current = request;
    setPlanning(true);
    try {
      let resolved = active;
      if (pinned.current !== query && resolved?.source !== "ai-local") {
        if (useAI) {
          const existing = local.current?.command === query ? local.current.task
            : planLocally(query, request.signal, setPlannerProgress).catch(() => undefined);
          const planned = await existing;
          request.signal.throwIfAborted();
          if (planned) resolved = { command: query, plan: planned, source: "ai-local" };
        }
        if (useJev && resolved?.source !== "ai-local") {
          try {
            const configuration = await fetch("/api/intent", { signal: request.signal, cache: "no-store" });
            const { configured } = await configuration.json() as { configured?: boolean };
            if (!configured) setNotice({ text: "Jev is unavailable here. Using the local parser." });
            else {
              const response = await fetch("/api/intent", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt: query }),
                signal: AbortSignal.any([request.signal, AbortSignal.timeout(6000)]),
              });
              const answer = await response.json() as { plan?: unknown; source?: string; notice?: string };
              if (!response.ok) throw new Error("Jev could not resolve the request.");
              request.signal.throwIfAborted();
              resolved = { command: query, plan: parsePlan(answer.plan), source: answer.source === "jev" ? "jev" : "regex" };
              if (typeof answer.notice === "string") setNotice({ text: answer.notice });
            }
          } catch {
            request.signal.throwIfAborted();
            setNotice({ text: "Jev is unavailable. Using the local parser." });
          }
        }
      }
      resolved ??= { command: query, plan: scoreSentence(query, draft?.kind), source: "regex" };
      pinned.current = query;
      setMatch(resolved);
      remember(resolved.plan.steps[0].tool);
      await now.run(resolved.plan, draft);
    } catch (error) {
      if (!request.signal.aborted) {
        setSuggest(true);
        setNotice({ text: error instanceof Error ? error.message : "Couldn’t match a tool.", error: true });
      }
    } finally {
      if (pending.current === request) {
        pending.current = null;
        setPlanning(false);
        setPlannerProgress(undefined);
      }
    }
  }

  function editorKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      setSuggest(false);
      setHighlight(-1);
      return;
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && alternatives.length) {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setHighlight((current) => current < 0 ? (direction === 1 ? 0 : alternatives.length - 1)
        : (current + direction + alternatives.length) % alternatives.length);
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (alternatives[highlight]) chooseTool(alternatives[highlight].id);
      else void submit();
    }
  }

  function reset() {
    setCommand("");
    setDraft(undefined);
    setMatch(undefined);
    focusEditor();
  }

  const hasSettings = plan?.steps.some(({ tool }) => Object.keys(toolDetails(tool).fields).length);
  const progress = now.running ? { step: now.progress, fraction: now.toolProgress?.progress ?? .45 } : undefined;
  const settings = <details className="palette-mode">
    <summary>{useJev ? "Jev enabled" : "Local mode"}</summary>
    <label><input type="checkbox" checked={useAI} onChange={(event) => {
      cancelPlanning();
      setUseAI(event.target.checked);
      if (event.target.checked) resetLocalPlanner();
    }} /> Use browser AI</label>
    <label><input type="checkbox" checked={useJev} onChange={(event) => setUseJev(event.target.checked)} /> Use TypeSafe Jev</label>
    <p>Browser AI downloads an approximately 870 MB model on first use. Jev can receive a command after you enable it and press Run.</p>
  </details>;

  return <main className="sentence-page" data-dragging={dragging || undefined}
    onFocusCapture={(event) => { if (event.target === editor.current) setFocused(true); }}
    onBlurCapture={(event) => { if (event.target === editor.current) setFocused(false); }}
    onDragOver={(event) => {
      if (!event.dataTransfer.types.includes("Files")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = busy ? "none" : "copy";
      if (!busy) setDragging(true);
    }}
    onDragLeave={(event) => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
    onDrop={(event) => {
      if (!event.dataTransfer.files.length) return;
      event.preventDefault();
      setDragging(false);
      void attach(Array.from(event.dataTransfer.files));
    }}>
    <SentenceHeader total={toolIds.length} browse={() => { if (!now.running) showTools(palette.current); }} />
    <div className="workbench" tabIndex={-1}>
    <section className="sentence-stage" aria-label="Command and tools">
      {initialTool && !now.result && <h1 className="sr-only">{toolDetails(initialTool).title}</h1>}
      <MorphCard mode={now.result ? "result" : first?.input ?? "idle"}>
      {now.result && plan ? <Receipt sentence={completedSentence(query, plan, files)} result={now.result}
        files={files} comparison={fileKind === "images" ? now.comparison : undefined} seconds={now.seconds}
        jev={active?.source === "jev" || useJev} reset={reset} /> : <>
        <div className="command-row"><SentenceEditor editor={editor} text={prompt} nodes={nodes} idle={idle} maxLength={MAX_PROMPT} disabled={busy}
          activeDescendant={alternatives[highlight] ? "alternative-" + highlight : undefined}
          progress={progress} history={history} snapshot={active} onEdit={(value, restored) => {
            setCommand(value);
            if (restored) pin(value, restored.plan, restored.source);
          }} onKey={editorKey}
          renderToken={(node) => node.type === "field"
            ? <SentenceToken token={node} disabled={busy} onValue={(value) => updateField(node, value)} close={focusEditor} />
            : node.type === "files" && fileKind ? <button ref={fileToken} className="sentence-token file-token" type="button"
              disabled={busy} aria-expanded={files.length ? fileMenu : undefined} data-inferred={!node.source || undefined}
              onClick={() => files.length ? setFileMenu(!fileMenu) : picker.current?.click()}
              onKeyDown={(event) => { if (event.key === "Escape") { setFileMenu(false); focusEditor(); } }}>
              {fileKind === "images" && files.length > 0 && <span className="thumbnail-stack" aria-hidden="true">
                {files.slice(0, 3).map((file, index) => <FileThumbnail file={file} key={file.name + index} />)}
              </span>}
              {fileLabel(fileKind, files)}</button> : null} />
          {!prompt && <FileStarter choose={(items) => void attach(items)} />}</div>
        {alternatives.length > 0 && <div className="alternatives">
          <span>Did you mean:</span>
          <ul id="command-suggestions" role="listbox" aria-label="Command suggestions">
            {alternatives.map(({ id, sentence }, index) => <li key={id} role="option" id={"alternative-" + index} aria-selected={highlight === index}>
              <button className="quiet" type="button" onClick={() => chooseTool(id)}>{sentence}</button>
            </li>)}
          </ul>
        </div>}
        {prompt && <section className="sentence-controls" aria-label="Workflow">
          {first && plan && <div className="tool-heading" key={plan.steps[0].tool}>
            <span className="tool-symbol" aria-hidden="true">{fileKind === "images" ? "▧" : first.input === "textPair" ? "⇄" : fileKind === "video" ? "▷" : fileKind === "audio" ? "♫" : fileKind === "pdfs" ? "▤" : first.input === "text" ? "Aa" : "⌘"}</span>
            <div><small>{first.category}</small><h2>{first.title}</h2></div>
          </div>}
          {plan && plan.steps.length > 1 && <ol className="pipeline" aria-label="Workflow steps">
            {plan.steps.map(({ tool }, i) => <li key={i} aria-current={now.running && now.progress === i ? "step" : undefined}>{toolDetails(tool).title}</li>)}
          </ol>}
          {fileKind && <input ref={picker} className="sr-only" type="file" tabIndex={-1} aria-label="Select files"
            accept={acceptsFiles[fileKind]} multiple onChange={(event) => {
              void attach(Array.from(event.target.files ?? [])); event.target.value = "";
            }} />}
          {fileKind && <button className="file-well" type="button" disabled={busy}
            onClick={() => files.length ? setFileMenu(!fileMenu) : picker.current?.click()}>
            {files.length && fileKind === "images" ? <FileThumbnail key={files[0].name + files[0].lastModified} file={files[0]} />
              : <span className="well-symbol" aria-hidden="true">{files.length ? "▤" : "＋"}</span>}
            <span><strong>{files.length ? files.length > 1 ? files.length + " files attached" : files[0].name
              : "Drop " + (fileKind === "pdfs" ? "PDFs" : fileKind === "audio" || fileKind === "video" ? fileKind + " files" : fileKind) + " here"}</strong>
              <small>{files.length ? "Manage files" : "or choose from your device"}</small></span>
          </button>}
          {fileMenu && files.length > 0 && <div className="file-list"
            onKeyDown={(event) => { if (event.key === "Escape") { setFileMenu(false); fileToken.current?.focus(); } }}>
            <ul>{files.map((file, index) => <li key={file.name + index}>
              <span>{file.name}</span>
              {files.length > 1 && <><button type="button" className="quiet" aria-label={"Move " + file.name + " up"} disabled={index === 0}
                onClick={() => setFileList(files.map((item, i) => i === index ? files[index - 1] : i === index - 1 ? file : item))}>↑</button>
                <button type="button" className="quiet" aria-label={"Move " + file.name + " down"} disabled={index === files.length - 1}
                  onClick={() => setFileList(files.map((item, i) => i === index ? files[index + 1] : i === index + 1 ? file : item))}>↓</button></>}
              <button type="button" className="quiet" aria-label={"Remove " + file.name}
                onClick={() => setFileList(files.filter((_, i) => i !== index))}>Remove</button>
            </li>)}</ul>
            <button type="button" className="quiet" onClick={() => picker.current?.click()}>Add files</button>
          </div>}
          {files[0] && (fileKind === "video" || fileKind === "audio") && <MediaPreview key={files[0].name + files[0].lastModified} file={files[0]} kind={fileKind} />}
          {first?.input === "text" && <textarea className="plain-text" aria-label="Input text" disabled={busy}
            value={draft?.kind === "text" ? draft.text : ""} maxLength={MAX_TEXT}
            placeholder="Paste or type text here" onChange={(event) => {
              setDraft({ kind: "text", text: event.target.value }); now.clearResult();
            }} />}
          {first?.input === "textPair" && <div className="text-pair">
            {(["first", "second"] as const).map((field) => {
              const label = field === "first" ? "First input" : "Second input";
              const pair = draft?.kind === "textPair" ? draft : { kind: "textPair" as const, first: "", second: "" };
              return <textarea key={field} className="plain-text" aria-label={label} placeholder={label} disabled={busy}
                value={pair[field]} maxLength={MAX_TEXT} onChange={(event) => {
                  setDraft(splitTextPair(event.target.value) ?? { ...pair, [field]: event.target.value }); now.clearResult();
                }} />;
            })}
          </div>}
          {dial && dial.field.type === "number" && <label className="option-dial">
            <span>{dial.field.label}<output>{dial.value ?? dial.field.default}{dial.unit && " " + dial.unit}</output></span>
            <input type="range" aria-label={"Adjust " + dial.field.label} min={dial.field.min} max={dial.field.max}
              value={Number(dial.value ?? dial.field.default)} disabled={busy}
              onChange={(event) => updateField(dial, event.target.valueAsNumber)} />
          </label>}
          <div className="command-actions">
            <button type="button" disabled={busy || proposing || /(?:\b(?:then|and)|[;,])\s*$/i.test(query)}
              aria-label={useJev && !now.running ? "Ask Jev" : plan && plan.steps.length > 1 ? "Run workflow" : "Run tool"}
              onClick={() => void submit()}>{now.running ? "Running…" : planning ? "Planning…" : "Run"} <kbd aria-hidden="true">↵</kbd></button>
            <button type="button" className="quiet" aria-label="Clear command" disabled={now.running} onClick={reset}>Clear</button>
            {active && <span className="source-label">{active.source}</span>}
          </div>
          {(hasSettings || canAppend) && <details className="sentence-settings">
            <summary>Settings {canAppend && "and steps"}</summary>
            {plan?.steps.map((step, index) => <div className="step-settings" key={step.tool + index}>
              {plan.steps.length > 1 && <span>{toolDetails(step.tool).title}</span>}
              {Object.entries(toolDetails(step.tool).fields).map(([name, field]) =>
                <label key={name}>{field.label}<SentenceToken token={{ type: "field", name, field,
                  value: step.options[name], unit: "", source: "", step: index, start: prompt.length, end: prompt.length }}
                  disabled={busy} onValue={(value) => updateField({ type: "field", name, field, value: step.options[name],
                    unit: "", source: "", step: index, start: prompt.length, end: prompt.length }, value)} /></label>)}
              {plan.steps.length > 1 && active && <button className="quiet" type="button" disabled={busy}
                aria-label={"Remove step " + (index + 1)} onClick={() => {
                  try {
                    const remaining = parsePlan({ steps: plan.steps.filter((_, i) => i !== index) });
                    pin(remaining.steps.map(({ tool }) => starterSentence(tool)).join(", then "), remaining, active.source);
                  } catch (error) { setNotice({ text: error instanceof Error ? error.message : "These steps cannot be combined.", error: true }); }
                }}>Remove</button>}
            </div>)}
            {canAppend && ending && <div className="append-step">
              <select aria-label="Choose a compatible step" disabled={busy} value={extraStep} onChange={(event) => setExtraStep(event.target.value as ToolId | "")}>
                <option value="">Choose a step…</option>
                {toolIds.filter((id) => accepts(toolDetails(id).input, ending)).map((id) => <option value={id} key={id}>{toolDetails(id).title}</option>)}
              </select>
              <button type="button" onClick={appendStep} disabled={!extraStep || busy}>Add step</button>
            </div>}
          </details>}
          {plannerProgress && <p className="quiet-status" role="status">{plannerProgress.progress < 1
            ? "Downloading browser model · " + Math.round(plannerProgress.progress * 100) + "%"
            : "Planning on this device…"}</p>}
          {now.running && <span className="sr-only" role="status">Running step {now.progress + 1} of {plan?.steps.length}</span>}
          {now.error && <p role="alert">{now.error}</p>}
          {notice && <p className="quiet-status" role={notice.error ? "alert" : "status"}>{notice.text}</p>}
        </section>}
        {initialTool && active?.plan.steps[0].tool === initialTool && toolDetails(initialTool).examples.length > 1 &&
          <div className="route-examples" aria-label="Tool examples">
            {toolDetails(initialTool).examples.slice(1, 4).map(({ prompt: example, input }) =>
              <button type="button" className="quiet" key={example} onClick={() => chooseExample(example, input)}>{example}</button>)}
          </div>}
        <span className="sr-only" role="status">{plan ? plan.steps.map(({ tool }) => toolDetails(tool).title).join(", ") +
          ". " + nodes.filter(({ type }) => type === "field" || type === "files").length + " editable tokens." : ""}</span>
      </>}
      </MorphCard>
      {!prompt && !now.result && <SentenceExamples preview={preview} choose={(example) => { preview(undefined); chooseExample(example); }} />}
    </section>
    <WorkspaceFooter jev={useJev} /></div>
    <ToolPalette dialog={palette} onChoose={chooseTool} recents={recents} settings={settings} />
  </main>;
}
