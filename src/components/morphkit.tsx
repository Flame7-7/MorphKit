"use client";

import { useEffect, useEffectEvent, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { classifyLocal, rankClause } from "@/lib/intent";
import { demoCommand, typeDemo } from "@/lib/demo";
import type { PlannerProgress } from "@/lib/local-planner";
import { planLocally, resetLocalPlanner } from "@/lib/planner-client";
import type { ToolData } from "@/lib/runner";
import { toolDetails, toolIds, type ToolId } from "@/lib/tools";
import { MAX_PROMPT, parsePlan, type Plan, type Source } from "@/lib/workflow";
import { commandSuggestions } from "./command-discovery";
import { starterCommands } from "./starter-commands";
import { readToolList, writeToolList } from "./tool-history";
import { ToolPalette } from "./tool-palette";
import { Workbench } from "./workbench";

type Match = { command: string; plan: Plan; source: Source; key: string };
type Notice = { text: string; error?: boolean };

function makeMatch(command: string, plan: Plan, source: Source): Match {
  return { command, plan, source, key: JSON.stringify(plan) };
}

function showTools(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
}

export function MorphKit({ initialTool, initialCommand = "", activate }: {
  initialTool?: ToolId;
  initialCommand?: string;
  activate?: "focus" | "tools" | "demo";
}) {
  const initialTitle = initialCommand || (initialTool ? toolDetails(initialTool).title : "");
  const [prompt, setPrompt] = useState(initialTitle);
  const [active, setActive] = useState<Match | undefined>(() => initialTool && !initialCommand ?
    makeMatch(initialTitle, parsePlan({ steps: [{ tool: initialTool }] }), "manual") : undefined);
  const [draft, setDraft] = useState<ToolData>();
  const [useAI, setUseAI] = useState(true);
  const [plannerProgress, setPlannerProgress] = useState<PlannerProgress>();
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [autoRun, setAutoRun] = useState(false);
  const [useJev, setUseJev] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>();
  const [unmatched, setUnmatched] = useState("");
  const [focusCount, setFocusCount] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(() => activate === "focus" && Boolean(initialCommand.trim()));
  const [highlighted, setHighlighted] = useState(-1);
  const [recents, setRecents] = useState(() => readToolList("recents"));
  const command = useRef<HTMLInputElement>(null);
  const surface = useRef<HTMLElement>(null);
  const palette = useRef<HTMLDialogElement>(null);
  const pointerOnControl = useRef(false);
  const pending = useRef<AbortController | null>(null);
  const localRequest = useRef<{ query: string; task: Promise<Plan>; abort: AbortController } | null>(null);
  const direct = useRef(initialTool && !initialCommand ? initialTitle : "");
  const demo = useRef<AbortController | null>(null);
  const query = prompt.trim();
  const waitingForMatch = Boolean(active && active.command !== query);
  const firstTool = active && toolDetails(active.plan.steps[0].tool);
  const chain = Boolean(active && active.plan.steps.length > 1);
  const suggestions = showSuggestions && !demoPlaying ? commandSuggestions(query) : [];
  const selected = highlighted < 0 ? undefined : suggestions[highlighted];

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.isComposing) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        palette.current?.close();
        command.current?.focus();
      }
      if (event.key === "/" && !event.altKey && !event.ctrlKey && !event.metaKey && !palette.current?.open) {
        const editable = event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]");
        if (editable && !(event.target === command.current && !command.current.value)) return;
        event.preventDefault();
        showTools(palette.current);
      }
    }
    window.addEventListener("keydown", shortcut);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => undefined);
    }
    return () => {
      window.removeEventListener("keydown", shortcut);
      pending.current?.abort();
      demo.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!query || direct.current === query) return;
    const timeout = window.setTimeout(() => {
      try {
        const next = makeMatch(query, classifyLocal(query, draft?.kind), "regex");
        setActive((previous) => previous?.command === query ? previous : next);
      } catch {
        setUnmatched(query);
      }
    }, 180);
    const abort = new AbortController();
    const local = window.setTimeout(() => {
      if (!useAI || demoPlaying || query.length < 3 || direct.current === query || localRequest.current?.query === query) return;
      const task = planLocally(query, abort.signal, setPlannerProgress);
      localRequest.current = { query, task, abort };
      void task.then((plan) => {
        if (!abort.signal.aborted) setActive(makeMatch(query, plan, "ai-local"));
      }).catch(() => undefined).finally(() => {
        if (!abort.signal.aborted) setPlannerProgress(undefined);
      });
    }, 550);
    return () => {
      window.clearTimeout(timeout);
      window.clearTimeout(local);
      abort.abort();
    };
  }, [query, useAI, demoPlaying, draft?.kind]);

  useEffect(() => {
    if (focusCount > 0) surface.current?.querySelector<HTMLElement>("[data-tool-heading]")?.focus();
  }, [focusCount]);

  useEffect(() => { writeToolList("recents", recents); }, [recents]);

  function cancelRequest() {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
  }

  function remember(id: ToolId) {
    setRecents((previous) => [id, ...previous.filter((item) => item !== id)].slice(0, 8));
  }

  function pinPlan() {
    if (active) remember(active.plan.steps[0].tool);
    localRequest.current?.abort.abort();
    direct.current = query;
    cancelRequest();
    setPlannerProgress(undefined);
  }

  function changePrompt(value: string) {
    cancelRequest();
    demo.current?.abort();
    demo.current = null;
    setDemoPlaying(false);
    setAutoRun(false);
    localRequest.current?.abort.abort();
    localRequest.current = null;
    direct.current = "";
    setPlannerProgress(undefined);
    setShowSuggestions(false);
    setHighlighted(-1);
    setPrompt(value);
    setNotice(undefined);
    if (!value.trim()) {
      setActive(undefined);
      setDraft(undefined);
    }
  }

  async function playDemo() {
    changePrompt("");
    const request = new AbortController();
    demo.current = request;
    setDemoPlaying(true);
    try {
      const response = await fetch("/demo/portrait.webp", { signal: request.signal });
      if (!response.ok) throw new Error("The demo photo could not load.");
      const blob = await response.blob();
      request.signal.throwIfAborted();
      const file = new File([blob], "portrait.webp", { type: "image/webp" });
      setDraft({ kind: "images", files: [file] });
      await typeDemo(request.signal, setPrompt);
      direct.current = demoCommand;
      setActive(makeMatch(demoCommand, classifyLocal(demoCommand), "regex"));
      setAutoRun(true);
    } catch (error) {
      if (!request.signal.aborted) setNotice({ text: error instanceof Error ? error.message : "The demo could not start.", error: true });
    } finally {
      if (demo.current === request) {
        demo.current = null;
        setDemoPlaying(false);
      }
    }
  }

  const start = useEffectEvent((action: typeof activate) => {
    if (action === "tools") showTools(palette.current);
    if (action === "focus") command.current?.focus();
    if (action === "demo") void playDemo();
  });
  useEffect(() => { start(activate); }, [activate]);

  function clear() {
    changePrompt("");
    command.current?.focus();
  }

  function openExample(value: string) {
    changePrompt(value);
    try { setActive(makeMatch(value, classifyLocal(value, draft?.kind), "regex")); }
    catch (error) { setNotice({ text: error instanceof Error ? error.message : "Couldn’t match a tool.", error: true }); }
    command.current?.focus();
  }

  function chooseTool(id: ToolId) {
    remember(id);
    const title = toolDetails(id).title;
    changePrompt(title);
    direct.current = title;
    setActive(makeMatch(title, parsePlan({ steps: [{ tool: id }] }), "manual"));
    palette.current?.close();
    setFocusCount((count) => count + 1);
  }

  function chooseSuggestion(item: ReturnType<typeof commandSuggestions>[number]) {
    chooseTool(item.tool);
  }

  function dismissSuggestions() {
    setShowSuggestions(false);
    setHighlighted(-1);
  }

  function commandKey(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      if (suggestions.length) {
        event.preventDefault();
        dismissSuggestions();
      } else if (prompt) {
        event.preventDefault();
        clear();
      }
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && (suggestions.length || query)) {
      const count = suggestions.length || commandSuggestions(query).length;
      if (!count) return;
      event.preventDefault();
      setShowSuggestions(true);
      const next = event.key === "ArrowDown" ? 1 : -1;
      setHighlighted((index) => index < 0 ? (next > 0 ? 0 : count - 1) : (index + next + count) % count);
    }
    if (event.key === "Enter" && selected && !busy) {
      event.preventDefault();
      chooseSuggestion(selected);
    }
    if (event.key === "Tab") dismissSuggestions();
  }

  function openLocal() {
    try {
      if (active?.command !== query) setActive(makeMatch(query, classifyLocal(query), "regex"));
      setFocusCount((count) => count + 1);
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Couldn’t match a tool.", error: true });
    }
  }

  async function resolveCommand() {
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    try {
      if (useAI && direct.current !== query) {
        const existing = localRequest.current;
        const task = existing?.query === query ? existing.task : planLocally(query, request.signal, setPlannerProgress);
        if (existing?.query !== query) localRequest.current = { query, task, abort: request };
        const plan = await task.catch(() => undefined);
        if (request.signal.aborted) return;
        if (plan) {
          setActive(makeMatch(query, plan, "ai-local"));
          setFocusCount((count) => count + 1);
          return;
        }
      }
      if (!useJev) { openLocal(); return; }
      const configuration = await fetch("/api/intent", { signal: request.signal, cache: "no-store" });
      const { configured } = await configuration.json() as { configured?: boolean };
      if (!configured) {
        setNotice({ text: "Jev is unavailable here. Using the local parser." });
        openLocal();
        return;
      }
      const response = await fetch("/api/intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: query }),
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(6000)]),
      });
      const answer = await response.json() as { plan?: unknown; source?: string; notice?: string };
      if (!response.ok) throw new Error("Jev could not resolve the request.");
      if (request.signal.aborted) return;
      setActive(makeMatch(query, parsePlan(answer.plan), answer.source === "jev" ? "jev" : "regex"));
      if (typeof answer.notice === "string") setNotice({ text: answer.notice });
      setFocusCount((count) => count + 1);
    } catch {
      if (request.signal.aborted) return;
      setNotice({ text: "Jev is unavailable. MorphKit is using its local tools." });
      openLocal();
    } finally {
      if (pending.current === request) {
        pending.current = null;
        setBusy(false);
        setPlannerProgress(undefined);
      }
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query || busy || demoPlaying) return;
    setShowSuggestions(false);
    setHighlighted(-1);
    setNotice(undefined);
    if (active?.command === query && active.source !== "regex") openLocal();
    else void resolveCommand();
  }

  const ranked = query && !demoPlaying ? rankClause(query, query, draft?.kind) : [];
  const uncertain = query && !demoPlaying && (unmatched === query && active?.command !== query ||
    ranked.length > 1 && ranked[0].score < 65 && ranked[0].score - ranked[1].score <= 4);
  const alternatives = uncertain ? [...new Set([...ranked.map(({ id }) => id),
    ...commandSuggestions(query).map(({ tool }) => tool)])].slice(0, 3) : [];
  const settings = <details className="palette-mode">
    <summary>{useJev ? "Jev enabled" : "Local mode"}</summary>
    <label className="mode-option"><input type="checkbox" checked={useAI} onChange={(event) => {
      cancelRequest();
      localRequest.current?.abort.abort();
      localRequest.current = null;
      setPlannerProgress(undefined);
      setUseAI(event.target.checked);
      if (event.target.checked) resetLocalPlanner();
    }} /> Use browser AI</label>
    <label className="mode-option"><input type="checkbox" checked={useJev} onChange={(event) => {
      cancelRequest();
      setNotice(undefined);
      setUseJev(event.target.checked);
    }} /> Use TypeSafe Jev</label>
    <p className="muted">Browser AI downloads an approximately 870 MB model on first use. Jev receives a submitted command only if enabled, configured, and local AI cannot plan it.</p>
  </details>;

  return <main className="workspace">
    <section ref={surface} className="morph-surface" data-kind={firstTool?.input}
      data-state={chain ? "workflow" : active ? "tool" : "idle"} aria-label="Command and tools"
      onPointerDownCapture={(event) => {
        pointerOnControl.current = event.target instanceof Element &&
          Boolean(event.target.closest("button, a, input, select, textarea"));
      }}
      onPointerUpCapture={() => { pointerOnControl.current = false; }}
      onPointerCancelCapture={() => {
        pointerOnControl.current = false;
        if (document.activeElement !== command.current) dismissSuggestions();
      }}
      onClick={(event) => {
        if (event.target instanceof Element && !event.target.closest("#command, .command-suggestions")) dismissSuggestions();
      }}>
      <form className="command-form" onSubmit={submit}>
        <label htmlFor="command">Type what you want to do</label>
        <div className="command-input">
          <input id="command" ref={command} aria-label="Describe a task" autoComplete="off" maxLength={MAX_PROMPT}
            aria-autocomplete="list" aria-controls={suggestions.length ? "command-suggestions" : undefined}
            aria-activedescendant={selected ? "suggestion-" + selected.key : undefined}
            aria-describedby={suggestions.length ? "command-suggestion-hint" : undefined}
            value={prompt} placeholder="Resize images to 800px wide"
            onBlur={(event) => {
              // Keep a clicked control in place until the pointer click reaches it.
              if (!pointerOnControl.current || !surface.current?.contains(event.relatedTarget)) dismissSuggestions();
            }}
            onChange={(event) => { changePrompt(event.target.value); setShowSuggestions(true); }} onKeyDown={commandKey} />
          {prompt && <>
            <button className="clear-command" type="button" aria-label="Clear command" onClick={clear}>Clear</button>
            <button type="submit" disabled={busy || demoPlaying || !query} aria-label={useJev ? "Ask Jev" : "Open tool"}>
              {busy ? "Planning…" : useJev ? "Ask Jev" : "Open"}
            </button>
          </>}
        </div>
      </form>
      {suggestions.length > 0 && <>
        <span id="command-suggestion-hint" className="sr-only">Use arrow keys to browse suggestions and Enter to select.</span>
        <ul id="command-suggestions" className="command-suggestions" role="listbox" aria-label="Command suggestions">
          {suggestions.map((item, index) => <li id={"suggestion-" + item.key} key={item.key} role="option" aria-selected={index === highlighted}
            onMouseDown={(event) => event.preventDefault()} onClick={() => chooseSuggestion(item)}>
            <span>{item.label}</span><small>{toolDetails(item.tool).category}</small>
          </li>)}
        </ul>
      </>}
      {alternatives.length > 0 && <div className="tool-examples">
        <p>Did you mean…</p>
        {alternatives.map((id) => <button type="button" className="link-button" key={id} onClick={() => chooseTool(id)}>{toolDetails(id).title}</button>)}
      </div>}
      {plannerProgress && <div className="planner-progress" role="status">
        <span>{plannerProgress.progress < 1 ? plannerProgress.text : "Planning on this device…"}</span>
        {plannerProgress.progress < 1 && <progress max={1} value={plannerProgress.progress} aria-label="Local AI download" />}
      </div>}
      {notice && <p className={notice.error ? "notice error" : "notice"} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
      {active && <section className="morph-body" aria-label="Workflow">
        {waitingForMatch && unmatched === query && <p className="matching-note" role="status">Keep typing to update this tool.</p>}
        <Workbench key={active.key} initial={active.plan} source={active.source}
          draft={draft} onDraftChange={setDraft} blocked={waitingForMatch || demoPlaying} autoRun={autoRun} onPinPlan={pinPlan} />
      </section>}
      {initialTool && active?.plan.steps[0].tool === initialTool && <div className="tool-examples" aria-label="Tool examples">
        {toolDetails(initialTool).examples.map(({ prompt, input }) =>
          <button type="button" className="link-button" key={prompt} onClick={() => {
            openExample(prompt);
            if (input) setDraft(input);
          }}>{prompt}</button>)}
      </div>}
    </section>
    {!active && !demoPlaying && <div className="launch-examples" aria-label="Example commands">
      {starterCommands.map(([label, example]) => <button className="link-button" type="button" key={label} onClick={() => openExample(example)}>{label}</button>)}
      <button className="link-button" type="button" onClick={() => void playDemo()}>Try the demo</button>
    </div>}
    {demoPlaying && <button type="button" className="link-button" onClick={clear}>Stop demo</button>}
    <div className="workspace-links">
      <button type="button" className="link-button" aria-haspopup="dialog" onClick={() => showTools(palette.current)}>
        Browse all {toolIds.length} tools
      </button>
    </div>
    <ToolPalette dialog={palette} onChoose={chooseTool} recents={recents} settings={settings} />
  </main>;
}
