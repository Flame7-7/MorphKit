"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { rankClause, splitPrompt, stepFromClause, UncertainCommand } from "@/lib/intent";
import type { PlannerProgress } from "@/lib/local-planner";
import { planLocally } from "@/lib/planner-client";
import { semanticCandidates, warmSemantic } from "@/lib/semantic-client";
import { matchSemantic } from "@/lib/semantic-plan";
import { canonicalImagePlan } from "@/lib/image-convert-aliases";
import { correctedTool, exportCorrections, rememberCorrection } from "./corrections";
import type { ToolData } from "@/lib/runner";
import { accepts, acceptsFiles, toolDetails, toolIds, type ToolId } from "@/lib/tools";
import { MAX_BYTES, MAX_FILES, MAX_PROMPT, MAX_TEXT, parsePlan, type Plan, type Source } from "@/lib/workflow";
import { splitTextPair } from "@/tools/types";
import { commandSuggestions } from "./command-discovery";
import { AttachmentThumbnail, Comparison, FileThumbnail, MediaPreview } from "./media-preview";
import { ColorOutput, CopyResult, FileResult, PdfStrip, TextCount, TextOutput } from "./live-result";
import { confident, hasInput, inlineIntent, needsRun, readyCommand } from "./card-intent";
import { MorphCard, useIdleSentence } from "./sentence-chrome";
import { SentenceEditor, type SentenceHistory } from "./sentence-editor";
import { fileLabel, filesKind, fileStart, isFileKind, optionLabel, replaceValue, scoreSentence, sentenceNodes,
  starterPlan, starterSentence, type FieldToken } from "./sentence-model";
import { SentenceToken } from "./sentence-token";
import { readToolList, writeToolList } from "./tool-history";
import { ToolPalette } from "./tool-palette";
import { usePlannerDownload } from "./use-planner-download";
import { useWorkflow } from "./use-workflow";
import { MostUsed, useMostUsed, WorkspaceFooter, WorkspaceIntro, WorkspaceNavigation } from "./workspace-navigation";
import { HomeLinks, LazyDiscovery } from "./home-discovery";
import { ShareActions } from "./share-actions";
import { recipes } from "@/data/recipes";
import { IdlePreview } from "./idle-preview";

type Match = { command: string; plan: Plan; source: Source };
type Notice = { text: string; error?: boolean };

function needsSmartPlan(command: string, input?: Parameters<typeof scoreSentence>[1]) {
  try {
    if (splitPrompt(command).length < 2) return false;
  } catch { return false; }
  try { return !confident(command, scoreSentence(command, input), input); }
  catch { return true; }
}

export function MorphKit({ initialTool: requestedTool, initialCommand = "", initialFiles, activate, initialCategory, stars, home }: {
  initialTool?: ToolId;
  initialCommand?: string;
  initialFiles?: File[];
  activate?: "focus" | "tools";
  initialCategory?: string;
  stars?: number;
  home?: boolean;
}) {
  const initialTool = requestedTool && toolIds.includes(requestedTool) ? requestedTool : undefined;
  const initial = initialCommand || (initialTool ? starterSentence(initialTool) : "");
  const initialRecipe = recipes.find(({ command }) => command === initial);
  const [prompt, setPrompt] = useState(initial);
  const [match, setMatch] = useState<Match | undefined>(() => initialRecipe
    ? { command: initial, plan: scoreSentence(initial), source: "manual" }
    : initialTool && !initialCommand
      ? { command: initial.trim(), plan: starterPlan(initialTool), source: "manual" } : undefined);
  const [draft, setDraft] = useState<ToolData>();
  const download = usePlannerDownload();
  const [showModelOffer, setShowModelOffer] = useState(false);
  const [useAI, setUseAI] = useState(true);
  const useLocalModel = useAI && download.state === "ready";
  const [useJev, setUseJev] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [plannerProgress, setPlannerProgress] = useState<PlannerProgress>();
  const [notice, setNotice] = useState<Notice>();
  const [unmatched, setUnmatched] = useState("");
  const [searchState, setSearchState] = useState<"idle" | "loading" | "ready">("idle");
  const [semanticChoices, setSemanticChoices] = useState<{ query: string; ids: ToolId[] }>();
  useEffect(() => {
    let stale = false;
    const timer = setTimeout(() => {
      setSearchState("loading");
      void warmSemantic().then((ready) => { if (!stale) setSearchState(ready ? "ready" : "idle"); });
    }, 3200);
    return () => { stale = true; clearTimeout(timer); };
  }, []);
  const [lookup, setLookup] = useState("");
  const [browse, setBrowse] = useState(false);
  const [browseCategory, setBrowseCategory] = useState(initialCategory);
  const [highlight, setHighlight] = useState(0);
  const [recents, setRecents] = useState(() => readToolList("recents"));
  const [focused, setFocused] = useState(false);
  const [fileMenu, setFileMenu] = useState(false);
  const [proposing, setProposing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [debug, setDebug] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [previewStep, setPreviewStep] = useState<number>();
  const { shortcuts, record } = useMostUsed();
  const lastUsedTool = useRef<{ id: ToolId; revision: number } | undefined>(undefined);
  const [expandedText, setExpandedText] = useState(false);
  const [fileChoices, setFileChoices] = useState<ToolId[]>([]);
  const [avifExport, setAvifExport] = useState(false);
  const adjusted = useRef(new Map<string, string | number>());
  const revision = useRef(0);
  const timing = useRef({ stamp: 0, intervals: [] as number[], delay: 250 });
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const editor = useRef<HTMLDivElement>(null);
  const history = useRef<SentenceHistory>(null);
  const picker = useRef<HTMLInputElement>(null);
  const fileToken = useRef<HTMLButtonElement>(null);
  const pending = useRef<AbortController | null>(null);
  const proposed = useRef<AbortController | null>(null);
  const local = useRef<{ command: string; task: Promise<Plan | undefined>; abort: AbortController } | null>(null);
  const pinned = useRef(initialRecipe || initialTool && !initialCommand ? initial.trim() : "");
  const query = prompt.trim();
  const inline = useMemo(() => inlineIntent(query), [query]);
  const active = useMemo(() => match?.command === query ? { ...match, plan: canonicalImagePlan(match.plan) } : undefined, [match, query]);
  const plan = active?.plan;
  const first = plan && toolDetails(plan.steps[0].tool);
  const fileKind = first && isFileKind(first.input) ? first.input : undefined;
  const files = draft && "files" in draft && fileKind && accepts(fileKind, draft.kind) ? draft.files : [];
  const now = useWorkflow();
  const recordResult = useEffectEvent((id: ToolId) => {
    if (lastUsedTool.current?.id === id && lastUsedTool.current.revision === revision.current) return;
    lastUsedTool.current = { id, revision: revision.current };
    record(id, toolDetails(id).title);
  });
  const resultTool = plan?.steps[0].tool;
  useEffect(() => {
    if (now.result && resultTool) recordResult(resultTool);
  }, [now.result, resultTool]);
  const idle = useIdleSentence(!home && !prompt && !focused && !browse);
  const nodes = useMemo(() => {
    if (plan?.steps[0].tool !== "unitLength" || !inline?.text) return sentenceNodes(prompt, plan);
    const parts = /^(\s*)(-?\d+(?:\.\d+)?)(\s*)(\w+)(\s+(?:to|in)\s+)(\w+)(\s*)$/i.exec(prompt);
    if (!parts) return sentenceNodes(prompt, plan);
    const [{ options }] = plan.steps;
    const fields = toolDetails("unitLength").fields;
    let start = 0;
    return parts.slice(1).map((source, i) => {
      const span = { start, end: start + source.length, step: 0, source };
      start = span.end;
      const name = i === 1 ? "amount" : i === 3 ? "from" : i === 5 ? "to" : undefined;
      if (!name) return { ...span, type: "text" as const };
      const field = name === "amount" ? { type: "text" as const, label: "Amount", default: source, max: 18 } : fields[name];
      return { ...span, name, field, type: "field" as const, value: name === "amount" ? source : options[name], unit: "" };
    });
  }, [prompt, plan, inline]);
  const inputKind = draft?.kind;
  const manualRun = Boolean(plan && needsRun(plan)) || useJev;
  const busy = (manualRun && now.running) || planning;
  const mode = first?.category === "Numbers & Calculators" ? "calculator" : first?.category === "Color" ? "color" : first?.input ?? "idle";
  const output = now.result?.kind === "text" ? now.result.text : "";
  const inputText = inline?.text ?? (draft?.kind === "text" ? draft.text : "");
  const longText = expandedText || inputText.length > 100 || inputText.includes("\n") || output.includes("\n");
  const liveDraft = useMemo<ToolData | undefined>(() => inline?.text
    ? { kind: "text", text: inline.text } : draft, [inline, draft]);
  const alternatives = useMemo(() => {
    if (fileChoices.length) return fileChoices;
    const compatible = (id: ToolId) => !inputKind || !isFileKind(inputKind) || accepts(toolDetails(id).input, inputKind);
    if (!browse && query && unmatched === query && !plan) {
      return [...new Set([...rankClause(query, query, inputKind).map(({ id }) => id),
        ...commandSuggestions(query).map(({ tool }) => tool), ...toolIds])].filter(compatible).slice(0, 3);
    }
    if (browse || query !== lookup || query.length < 3 || !readyCommand(query) || proposing || plan) return [];
    const ranks = rankClause(query, query, inputKind);
    return [...new Set([...ranks.filter(({ score }) => score >= 35).map(({ id }) => id),
      ...commandSuggestions(query).filter(({ score }) => score >= 4).map(({ tool }) => tool),
      ...ranks.map(({ id }) => id)])].filter(compatible).slice(0, 3);
  }, [browse, query, lookup, proposing, plan, inputKind, fileChoices, unmatched]);

  const visibleAlternatives = !browse && !plan && semanticChoices?.query === query && semanticChoices.ids.length
    ? semanticChoices.ids : alternatives;

  const runLive = useEffectEvent((current: Plan, data?: ToolData) => { void now.run(current, data); });
  useEffect(() => {
    if (!plan || manualRun || !hasInput(plan, liveDraft)) return;
    const timer = setTimeout(() => runLive(plan, liveDraft), 250);
    return () => clearTimeout(timer);
  }, [plan, liveDraft, manualRun]);

  const updatePlannerProgress = useEffectEvent((report: PlannerProgress) => setPlannerProgress(report));
  useEffect(() => {
    if (browse || (!inline && (query.length < 3 || !readyCommand(query))) ||
      fileChoices.length || proposed.current || pinned.current === query) return;
    const abort = new AbortController();
    const current = revision.current;
    const timer = window.setTimeout(() => {
      setLookup(query);
      const valid = () => !abort.signal.aborted && revision.current === current && pinned.current !== query;
      const correction = correctedTool(query);
      if (correction && valid() && (!inputKind || accepts(toolDetails(correction).input, inputKind))) {
        try {
          const corrected = parsePlan({ steps: [stepFromClause(correction, query)] });
          setMatch({ command: query, plan: corrected, source: "manual" });
          return;
        } catch { /* Fall through if the saved tool's fields have changed. */ }
      }
      if (inline && valid()) {
        setMatch({ command: query, plan: inline.plan, source: "regex" });
        return;
      }
      const task = queue.current.then(async () => {
        if (!valid() || !useLocalModel || !needsSmartPlan(query, inputKind)) return;
        return planLocally(query, abort.signal, (report) => { if (valid()) updatePlannerProgress(report); }).catch(() => undefined);
      });
      queue.current = task;
      local.current = { command: query, task, abort };
      void task.then((result) => {
        if (!valid() || pending.current) return;
        if (result) setMatch({ command: query, plan: restoreFields(result, query), source: "ai-local" });
        else {
          try {
            const parsed = scoreSentence(query, inputKind);
            if (confident(query, parsed, inputKind)) setMatch({ command: query, plan: restoreFields(parsed, query), source: "regex" });
          } catch { /* Keep suggestions available. */ }
          if (searchState === "ready") {
            void (async () => {
              const rows = await semanticCandidates(splitPrompt(query), abort.signal);
              if (!rows || !valid() || pending.current) return;
              const semantic = matchSemantic(query, rows, inputKind);
              if (semantic.plan) setMatch({ command: query, plan: restoreFields(semantic.plan, query), source: "semantic" });
              else setSemanticChoices({ query, ids: semantic.alternatives.map(({ id }) => id) });
            })().catch(() => undefined);
          }
        }
        setPlannerProgress(undefined);
      });
    }, timing.current.delay);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [query, inputKind, useLocalModel, fileChoices, inline, browse, searchState]);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.isComposing) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setBrowse(false);
        focusEditor();
      } else if (event.key === "/" && !event.altKey && !event.ctrlKey && !event.metaKey) {
        const editable = event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]");
        if (editable && (event.target !== editor.current || editor.current.textContent)) return;
        event.preventDefault();
        setBrowse(true);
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
    revision.current++;
    setLookup("");
    setMatch(undefined);
    setActiveStep(0);
    setPreviewStep(undefined);
    setFileChoices([]);
    cancelPlanning();
    proposed.current?.abort();
    proposed.current = null;
    pinned.current = "";
    setProposing(false);
    setHighlight(0);
    setNotice(undefined);
    setFileMenu(false);
    setPrompt(value);
    now.clearResult();
  }

  function pin(command: string, updated: Plan, source: Source) {
    cancelPlanning();
    pinned.current = command.trim();
    setPrompt(command);
    setMatch({ command: command.trim(), plan: updated, source });
    setHighlight(0);
    now.clearResult();
  }

  async function chooseTool(id: ToolId, correction = false) {
    if (!toolIds.includes(id)) return;
    if (correction && query && !fileChoices.length) {
      try { if (splitPrompt(query).length === 1) rememberCorrection(query, id); } catch { /* Only save complete clauses. */ }
    }
    setCommand("");
    setBrowse(false);
    remember(id);
    focusEditor();
    const sentence = starterSentence(id);
    const plan = starterPlan(id);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const animation = new AbortController();
      proposed.current = animation;
      setProposing(true);
      const stride = Math.max(1, Math.ceil(sentence.length / 11));
      for (let length = stride; length < sentence.length; length += stride) {
        if (animation.signal.aborted) return;
        setPrompt(sentence.slice(0, length));
        await new Promise((resolve) => setTimeout(resolve, 16));
      }
      if (animation.signal.aborted) return;
      proposed.current = null;
      setProposing(false);
    }
    pin(sentence, plan, "manual");
    if (editor.current === document.activeElement) focusEditor();
  }

  async function attach(added: File[]) {
    if (!added.length) return;
    const kind = filesKind(added);
    let current = active;
    if (query && (!current || current.source === "regex" && !accepts(toolDetails(current.plan.steps[0].tool).input, kind))) {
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
      if (current !== active) pin(prompt, current.plan, current.source);
      return;
    }
    if (kind === "images" || kind === "pdfs") {
      setCommand(kind === "images" ? "Resize, convert or remove background?" : "Merge, split or compress this PDF?");
      setFileChoices(kind === "images" ? ["imageResize", "imageConvert", "imageBackground"] : ["pdfMerge", "pdfSplit", "pdfCompress"]);
      focusEditor();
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
    if (activate === "tools") setBrowse(true);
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
    if (token.name === "amount" && plan.steps[0].tool === "unitLength") {
      if (typeof value !== "string" || !/^-?\d+(?:\.\d+)?$/.test(value)) {
        setNotice({ text: "Enter a number.", error: true });
        return;
      }
      pin(prompt.slice(0, token.start) + value + prompt.slice(token.end), plan, active.source);
      return;
    }
    const steps = plan.steps.map((step, index) => {
      if (index !== token.step) return step;
      const options = { ...step.options };
      if (value === undefined) delete options[token.name];
      else options[token.name] = value;
      return { ...step, options };
    });
    try {
      const validated = parsePlan({ steps });
      const key = token.step + ":" + plan.steps[token.step].tool + ":" + token.name;
      if (value === undefined) adjusted.current.delete(key);
      else adjusted.current.set(key, value);
      const replacement = replaceValue(token, value);
      if (token.value !== value) history.current?.checkpoint();
      pin(prompt.slice(0, token.start) + replacement + prompt.slice(token.end), validated, active.source);
      setNotice(undefined);
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Check this setting.", error: true });
    }
  }

  function restoreFields(plan: Plan, command: string) {
    const clauses = splitPrompt(command);
    const steps = plan.steps.map((step, i) => {
      const supplied = stepFromClause(step.tool, clauses[i] ?? "").options;
      const options = { ...step.options };
      for (const name of Object.keys(toolDetails(step.tool).fields)) {
        const value = adjusted.current.get(i + ":" + step.tool + ":" + name);
        if (value !== undefined && !Object.hasOwn(supplied, name)) options[name] = value;
      }
      return { ...step, options };
    });
    try { return parsePlan({ steps }); } catch { return plan; }
  }

  function editCommand(value: string, pasted = false) {
    if (value === "/" && !prompt) { setBrowse(true); return; }
    setUnmatched("");
    const stamp = performance.now();
    const gap = stamp - timing.current.stamp;
    const intervals = pasted || gap >= 1500 || !timing.current.stamp ? [] : [...timing.current.intervals, gap].slice(-6);
    const sorted = [...intervals].sort((a, b) => a - b);
    const median = sorted.length ? (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2 : 0;
    timing.current = { stamp, intervals, delay: Math.max(250, Math.min(1000, median * 1.5 + 50)) };
    setCommand(value);
  }

  async function submit() {
    if (!query || busy || proposed.current || pending.current) return;
    setHighlight(0);
    setNotice(undefined);
    const request = new AbortController();
    pending.current = request;
    setPlanning(true);
    try {
      let resolved = active;
      if (pinned.current !== query && resolved?.source !== "ai-local") {
        if (useLocalModel && needsSmartPlan(query, draft?.kind)) {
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
      resolved = { ...resolved, plan: canonicalImagePlan(resolved.plan) };
      pinned.current = query;
      setMatch(resolved);
      remember(resolved.plan.steps[0].tool);
      if (resolved.plan.steps.some(({ tool }) => toolDetails(tool).category === "Local AI") && download.state !== "ready") {
        if (download.state === "later") download.offer();
        return;
      }
      await now.run(resolved.plan, liveDraft);
    } catch (error) {
      if (!request.signal.aborted) {
        if (error instanceof UncertainCommand) {
          setNotice(undefined);
          setUnmatched(query);
        } else setNotice({ text: error instanceof Error ? error.message : "Couldn’t match a tool.", error: true });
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
    if (event.key === "Escape") { event.preventDefault(); reset(); return; }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && visibleAlternatives.length) {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setHighlight((current) => current < 0 ? (direction === 1 ? 0 : visibleAlternatives.length - 1)
        : (current + direction + visibleAlternatives.length) % visibleAlternatives.length);
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (visibleAlternatives[highlight]) chooseTool(visibleAlternatives[highlight], true);
      else if (!manualRun && output) void navigator.clipboard.writeText(output).catch(() => undefined);
      else if (manualRun || !plan && readyCommand(query)) void submit();
    }
  }

  function reset() {
    adjusted.current.clear();
    setExpandedText(false);
    setCommand("");
    setDraft(undefined);
    setMatch(undefined);
    focusEditor();
  }

  const progress = now.running ? { step: now.progress, fraction: now.toolProgress?.progress ?? .45 } : undefined;
  const settings = <details className="palette-mode">
    <summary>{useJev ? "Jev enabled" : "Local mode"}</summary>
    {download.state === "ready" ? <label><input type="checkbox" checked={useAI} onChange={(event) => {
      cancelPlanning();
      setUseAI(event.target.checked);
    }} /> Use experimental Smart mode</label> : <button type="button" className="quiet" disabled={download.state === "downloading"}
      onClick={() => { download.offer(); setShowModelOffer(true); setBrowse(false); }}>Set up experimental Smart mode</button>}
    <label><input type="checkbox" checked={useJev} onChange={(event) => setUseJev(event.target.checked)} /> Use TypeSafe Jev</label>
    <label><input type="checkbox" checked={debug} onChange={(event) => setDebug(event.target.checked)} /> Show planner source</label>
    <p>{useJev ? "Files and results stay in your browser. Submitted commands may use Jev." : "Everything runs in your browser. No uploads."}</p>
    <p>Browser AI uses an optional model download. Jev can receive a command after you enable it and press Run.</p>
  </details>;

  const step = plan?.steps[activeStep] ? activeStep : 0;
  const stepId = plan?.steps[step].tool;
  const stepTool = stepId && toolDetails(stepId);
  useEffect(() => {
    if (stepId !== "imageConvert") return;
    let stale = false;
    const canvas = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(1, 1) : document.createElement("canvas");
    if (!canvas.getContext("2d")) return;
    const encoded = "convertToBlob" in canvas ? canvas.convertToBlob({ type: "image/avif" })
      : new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/avif"));
    void encoded.then((blob) => { if (!stale) setAvifExport(blob?.type === "image/avif"); }).catch(() => undefined);
    return () => { stale = true; };
  }, [stepId]);
  const fields = stepTool ? Object.entries(stepTool.fields) : [];
  const toolOptions = plan && mode !== "calculator" && fields.length > 0 && (<div className="tool-options">
    {fields.map(([name, field]) => {
      const token = nodes.find((node): node is FieldToken => node.type === "field" && node.name === name && node.step === step)
        ?? { type: "field" as const, name, field, value: plan.steps[step].options[name], unit: "", source: "",
          start: prompt.length, end: prompt.length, step };
      return <div key={name} className="tool-option"><small>{field.label}</small>
        {field.type === "select" && field.values.length <= 6 ? <div className="segments" role="group" aria-label={field.label}>
          {field.values.filter((value) => value !== "avif" || avifExport).map((value) => <button type="button" key={value} aria-pressed={(token.value ?? field.default) === value}
            disabled={busy} onClick={() => updateField(token, value)}>{optionLabel(value)}</button>)}</div>
          : <SentenceToken token={{ ...token, value: token.value ?? (field.type === "number" && field.optional ? undefined : field.default) }}
            disabled={busy} onValue={(value) => updateField(token, value)} />}</div>;
    })}
  </div>);
  const fileResult = now.result?.kind === "text" ? undefined : now.result;
  const intermediate = previewStep === undefined ? undefined : now.artifacts[previewStep]?.data;

  return <main className="sentence-page" data-home={home || undefined} data-active={Boolean(plan) || undefined} data-dragging={dragging || undefined}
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
    <WorkspaceNavigation onBrowse={() => {
      setBrowseCategory(undefined);
      setBrowse(!browse);
      if (browse) focusEditor();
    }} expanded={browse} morph={plan?.steps[0].tool} />
    <div className="workbench" tabIndex={-1}>
    <section className="sentence-stage" aria-label="Command and tools">
      {home && !plan && <WorkspaceIntro />}
      {!home && initialTool && !now.result && <h1 className="sr-only">{toolDetails(initialTool).title}</h1>}
      <MorphCard mode={browse ? "browse" : mode}>
        {plannerProgress && !plan && <div className="top-progress" aria-hidden="true">
          <span style={{ transform: "scaleX(" + plannerProgress.progress + ")" }} /></div>}
        {browse && <>
          <div className="command-tabs" role="tablist" aria-label="Command bar">
            <button type="button" role="tab" aria-selected={false} aria-controls="command-editor-panel" tabIndex={-1}
              onClick={() => { setBrowse(false); focusEditor(); }}>Command</button>
            <button id="command-tools-tab" type="button" role="tab" aria-selected={true} aria-controls="command-tools-panel"
              onKeyDown={(event) => {
                if (["ArrowLeft", "ArrowRight", "Home", "Escape"].includes(event.key)) {
                  event.preventDefault(); setBrowse(false); focusEditor();
                }
              }}>All tools</button>
          </div>
          <div id="command-tools-panel" role="tabpanel" aria-labelledby="command-tools-tab">
            <ToolPalette key={browseCategory} initialCategory={browseCategory} onClose={() => { setBrowse(false); focusEditor(); }} onChoose={chooseTool} recents={recents} settings={settings} />
          </div>
        </>}
        <div id="command-editor-panel" className="command-row" hidden={browse}><SentenceEditor editor={editor} text={prompt} nodes={nodes} idle={idle} maxLength={MAX_PROMPT}
          activeDescendant={visibleAlternatives[highlight] ? "alternative-" + highlight : undefined}
          progress={progress} history={history} snapshot={active} onEdit={(value, restored, pasted) => {
            editCommand(value, pasted);
            if (restored) pin(value, restored.plan, restored.source);
          }} onKey={editorKey}
          renderToken={(node) => node.type === "field"
            ? mode === "calculator" ? <SentenceToken token={node} disabled={busy} onValue={(value) => updateField(node, value)} close={focusEditor} /> : node.source
            : node.type === "files" && fileKind ? <button ref={fileToken} className="sentence-token file-token" type="button"
              disabled={busy} aria-expanded={files.length ? fileMenu : undefined} data-inferred={!node.source || undefined}
              onClick={() => files.length ? setFileMenu(!fileMenu) : picker.current?.click()}
              onKeyDown={(event) => { if (event.key === "Escape") { setFileMenu(false); focusEditor(); } }}>
              {files[0] && <AttachmentThumbnail key={files[0].name + files[0].lastModified} file={files[0]} />}
              <span>{fileLabel(fileKind, files).replace(/^\[|\]$/g, "")}</span>
              {files.length > 0 && <small aria-hidden="true">{Math.max(1, Math.round(files.reduce((sum, file) => sum + file.size, 0) / 1000))} KB</small>}
            </button> : null} />
        </div>
        {home && !prompt && !focused && !browse && <IdlePreview />}
        {!browse && plan && first && <section className="sentence-controls" aria-label="Workflow">
          {(stepTool && stepTool.beta || stepId === "imageUpscale2x") && <p className="quiet-status">
            {stepTool && stepTool.beta && <strong>Beta · </strong>}{stepTool && stepTool.description}</p>}
          {(now.running || plannerProgress) && <div className="top-progress" aria-hidden="true"><span style={{
            transform: "scaleX(" + (plannerProgress?.progress ?? (now.progress + (now.toolProgress?.progress ?? .15)) / plan.steps.length) + ")",
          }} /></div>}
          {plan.steps.length > 1 && <ol className="pipeline" aria-label="Workflow steps">
            {plan.steps.map(({ tool }, index) => {
              const done = now.artifacts[index];
              const status = done ? "Done · " + done.seconds.toFixed(2) + " s" :
                now.running && now.progress === index ? "Running" :
                  now.error && now.progress === index ? "Failed · " + now.error : "Pending";
              return <li key={index} aria-current={(now.running ? now.progress : activeStep) === index ? "step" : undefined}>
                <button type="button" className="quiet" aria-label={toolDetails(tool).title} aria-description={status}
                  aria-expanded={activeStep === index} onClick={() => {
                    setActiveStep(index);
                    setPreviewStep(done && previewStep !== index ? index : undefined);
                  }}>{toolDetails(tool).title}</button>
                <small>{status}</small>
                {now.running && now.progress === index && <progress
                  aria-label={toolDetails(tool).title + " progress"} value={now.toolProgress?.progress} max={1} />}
              </li>;
            })}
          </ol>}
          {intermediate?.kind === "text" && <TextOutput value={intermediate.text} />}
          {intermediate?.kind === "images" && intermediate.files[0] && (files[0]?.type.startsWith("image/")
            ? <Comparison before={files[0]} after={intermediate.files[0]} />
            : <FileThumbnail file={intermediate.files[0]} />)}
          {(intermediate?.kind === "video" || intermediate?.kind === "audio") && intermediate.files[0] &&
            <MediaPreview file={intermediate.files[0]} kind={intermediate.kind} />}
          {intermediate?.kind === "pdfs" && intermediate.files[0] && <PdfStrip file={intermediate.files[0]} operation="" options={{}} />}
          {fileKind && <input ref={picker} className="sr-only" type="file" tabIndex={-1} aria-label="Select files"
            accept={acceptsFiles[fileKind]} multiple onChange={(event) => {
              void attach(Array.from(event.target.files ?? [])); event.target.value = "";
            }} />}
          {fileKind && (!now.result || fileKind !== "images") && <button className="file-well" type="button" disabled={busy}
            onClick={() => files.length ? setFileMenu(!fileMenu) : picker.current?.click()}>
            {files.length > 0 && fileKind === "images" ? <FileThumbnail key={files[0].name + files[0].lastModified} file={files[0]} />
              : null}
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
          {fileKind === "pdfs" && files[0] && <PdfStrip file={files[0]} operation={first.title} options={plan.steps[0].options} />}
          {first.input === "text" && !inline?.text && <div className={mode === "text" && longText ? "text-pair" : "compact-text"}>
            <div className="text-pane"><label><span>Input</span><textarea className="plain-text" aria-label="Input text" disabled={busy}
              value={inputText} maxLength={MAX_TEXT} placeholder="Paste or type text here" onChange={(event) => {
                setDraft({ kind: "text", text: event.target.value }); now.clearResult();
              }} onPaste={() => setExpandedText(true)} /></label><div className="pane-meta"><TextCount value={inputText} /></div></div>
            {mode === "text" && (longText || output) && <TextOutput value={output} />}
          </div>}
          {first.input === "textPair" && <div className="text-pair">
            {(["first", "second"] as const).map((field) => {
              const label = field === "first" ? "First input" : "Second input";
              const pair = draft?.kind === "textPair" ? draft : { kind: "textPair" as const, first: "", second: "" };
              return <label className="text-pane" key={field}>{label}<textarea className="plain-text" aria-label={label} placeholder={label}
                disabled={busy} value={pair[field]} maxLength={MAX_TEXT} onChange={(event) => {
                  setDraft(splitTextPair(event.target.value) ?? { ...pair, [field]: event.target.value }); now.clearResult();
                }} /><TextCount value={pair[field]} /></label>;
            })}
          </div>}
          {(fileResult || fileKind && toolOptions) && <FileResult result={fileResult} inputs={files} plan={plan}
            comparisons={fileKind === "images" ? now.comparisons : []} controls={fileKind ? toolOptions : undefined} jev={active?.source === "jev" || useJev} />}
          {mode === "calculator" && output && <div className="result-center">
            <CopyResult key={output} value={output} large />
          </div>}
          {mode === "text" && inline?.text && output && (longText
            ? <div className="text-pair"><label className="text-pane">Input
              <textarea className="plain-text" aria-label="Input text" readOnly value={inline.text} /></label>
              <TextOutput value={output} /></div>
            : <div className="result-center compact-inline"><CopyResult key={output} value={output} large /></div>)}
          {mode === "color" && output && <ColorOutput value={output} source={inputText} />}
          {mode === "none" && output && <div className="result-center">
            <CopyResult key={output} value={output} large />
            <div><button type="button" className="quiet" onClick={() => void now.run(plan, liveDraft)}>Regenerate</button>
              <CopyResult key={"copy" + output} value={output} /></div></div>}
          {mode === "none" && now.result && now.result.kind !== "text" &&
            <button type="button" className="quiet" onClick={() => void now.run(plan, liveDraft)}>Regenerate</button>}
          {output && (mode === "textPair" || fileKind) && <TextOutput value={output} />}
          {!fileKind && toolOptions}
          {manualRun && !now.result && <div className="command-actions">
            <button type="button" className="primary" disabled={busy || proposing}
              aria-label={useJev && !now.running ? "Ask Jev" : plan.steps.length > 1 ? "Run workflow" : "Run tool"}
              onClick={() => void submit()}>{now.running ? "Running…" : planning ? "Planning…" : "Run"}</button>
          </div>}
          {manualRun && now.result && <button type="button" className="quiet rerun" onClick={() => void now.run(plan, liveDraft)}>Run again</button>}
          {debug && active && <small className="source-label">{active.source}</small>}
          {output && <span className="sr-only" role="status">Result ready.</span>}
          {plannerProgress && <p className="quiet-status" role="status">Planning on this device…</p>}
          {now.running && <span className="sr-only" role="status">Running step {now.progress + 1} of {plan?.steps.length}</span>}
          {now.error && <p role="alert">{now.error}</p>}
          {notice && <p className="quiet-status" role={notice.error ? "alert" : "status"}>{notice.text}</p>}
        </section>}
        <span className="sr-only" role="status">{plan ? plan.steps.map(({ tool }) => toolDetails(tool).title).join(", ") +
          ". " + nodes.filter(({ type }) => type === "field" || type === "files").length + " editable tokens." : ""}</span>
        {visibleAlternatives.length > 0 && <ul className="command-suggestions" id="command-suggestions" role="listbox" aria-label="Command suggestions">
          {visibleAlternatives.map((id, index) => {
            const tool = toolDetails(id);
            return <li key={id} role="option" id={"alternative-" + index} aria-selected={highlight === index}>
              <button type="button" tabIndex={-1} onPointerMove={() => setHighlight(index)} onClick={() => void chooseTool(id, true)}>
                <span>{tool.title}</span><small>{tool.category}</small>
              </button>
            </li>;
          })}
        </ul>}
        {!browse && !plan && searchState === "loading" && <p className="bar-message" role="status">Loading search · 23 MB</p>}
        {!browse && !plan && query && (unmatched === query || semanticChoices?.query === query) && <div className="bar-message command-actions">
          <span role="status">No match. Closest tools are shown above.</span>
          <button type="button" className="quiet" onClick={() => setBrowse(true)}>Browse tools</button>
        </div>}
        {!browse && download.state === "downloading" && <div className="bar-message command-actions model-download">
          <div className="top-progress" aria-hidden="true"><span style={{ transform: "scaleX(" + download.progress + ")" }} /></div>
          <span role="status">Downloading browser model · {Math.round(download.progress * 100)}%</span>
          <button type="button" className="quiet" onClick={download.decline}>Cancel download</button>
        </div>}
        {!browse && download.state === "offer" && showModelOffer && <div className="bar-message model-download">
          <p>Smarter commands need a one-time 870 MB download. Works offline after.</p>
          {download.error && <p role="status">{download.error}</p>}
          <button type="button" className="quiet" onClick={() => void download.start("download")}>Download</button>
          <button type="button" className="quiet" onClick={download.decline}>Not now</button>
        </div>}
        {!browse && !plan && notice && <p className="bar-message" role={notice.error ? "alert" : "status"}>{notice.text}</p>}
      </MorphCard>
      {!browse && query && <ShareActions key={query} command={query} result={now.result} />}
      {home && !browse && !query && <HomeLinks open={(value) => {
        setCommand(value);
        pin(value, scoreSentence(value), "manual");
        focusEditor();
      }} />}
      {!browse && !query && <MostUsed shortcuts={shortcuts} onChoose={(id) => void chooseTool(id)} />}
    </section>
    </div>
    {home && <LazyDiscovery stars={stars} open={(value, category) => {
      if (category) { setBrowseCategory(value); setBrowse(true); }
      else { setBrowse(false); setCommand(value); focusEditor(); }
      window.scrollTo(0, 0);
    }} />}
    <WorkspaceFooter menu={<details><summary>Corrections</summary><button type="button" className="quiet" onClick={exportCorrections}>Export my corrections</button></details>} />
  </main>;
}
