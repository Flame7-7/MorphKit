"use client";

import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { ArrowDown, ChevronDown, Command, CornerDownLeft, Grid2X2, LockKeyhole, Play, Sparkles, X } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { classifyLocal, rankClause } from "@/lib/intent";
import { demoCommand, typeDemo } from "@/lib/demo";
import type { PlannerProgress } from "@/lib/local-planner";
import { planLocally, resetLocalPlanner } from "@/lib/planner-client";
import type { ToolData } from "@/lib/runner";
import { categories, toolDetails, type Category, type ToolId } from "@/lib/tools";
import { MAX_PROMPT, parsePlan, type Plan, type Source } from "@/lib/workflow";
import { categoryIcons, Mark, ToolIcon } from "./icons";
import { commandSuggestions, exampleCommands, useCommandPlaceholder } from "./command-discovery";
import { ToolPalette } from "./tool-palette";
import { Workbench } from "./workbench";

type Match = { command: string; plan: Plan; source: Source; key: string };
type Notice = { text: string; error?: boolean };
const exampleFilters = ["All tools", ...categories] as const;

function makeMatch(command: string, plan: Plan, source: Source): Match {
  return { command, plan, source, key: JSON.stringify(plan) };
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
  const [modeOpen, setModeOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>();
  const [unmatched, setUnmatched] = useState("");
  const [focusCount, setFocusCount] = useState(0);
  const [commandFocused, setCommandFocused] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [exampleFilter, setExampleFilter] = useState<Category | "All tools">("All tools");
  const command = useRef<HTMLInputElement>(null);
  const surface = useRef<HTMLElement>(null);
  const palette = useRef<HTMLDialogElement>(null);
  const mode = useRef<HTMLDivElement>(null);
  const pointerOnControl = useRef(false);
  const pending = useRef<AbortController | null>(null);
  const localRequest = useRef<{ query: string; task: Promise<Plan>; abort: AbortController } | null>(null);
  const direct = useRef(initialTool && !initialCommand ? initialTitle : "");
  const demo = useRef<AbortController | null>(null);
  const query = prompt.trim();
  const waitingForMatch = Boolean(active && active.command !== query);
  const firstTool = active && toolDetails(active.plan.steps[0].tool);
  const chain = Boolean(active && active.plan.steps.length > 1);
  const placeholder = useCommandPlaceholder(commandFocused || Boolean(prompt));
  const reducedMotion = useReducedMotion();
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
        palette.current?.showModal();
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

  useEffect(() => {
    if (!modeOpen) return;
    function outside(event: PointerEvent) {
      if (!mode.current?.contains(event.target as Node)) setModeOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setModeOpen(false);
        mode.current?.querySelector("button")?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [modeOpen]);

  function cancelRequest() {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
  }

  function pinPlan() {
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
    if (action === "tools") palette.current?.showModal();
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
    const title = toolDetails(id).title;
    changePrompt(title);
    direct.current = title;
    setActive(makeMatch(title, parsePlan({ steps: [{ tool: id }] }), "manual"));
    palette.current?.close();
    setFocusCount((count) => count + 1);
  }

  function chooseSuggestion(item: ReturnType<typeof commandSuggestions>[number]) {
    if (item.prompt) openExample(item.prompt);
    else chooseTool(item.tool);
  }

  function dismissSuggestions() {
    setShowSuggestions(false);
    setHighlighted(-1);
  }

  function commandKey(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && !modeOpen) {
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

  return (
    <MotionConfig reducedMotion="user" transition={{ layout: { type: "spring", stiffness: 320, damping: 30 } }}>
      <div className="app-shell">
        <header className="topbar">
          <button className="brand" type="button" onClick={clear}><Mark /> MorphKit</button>
          <div className="top-actions">
            <button className="tools-trigger" type="button" onClick={() => palette.current?.showModal()} aria-haspopup="dialog">
              <Grid2X2 size={16} aria-hidden="true" /><span>Tools</span><kbd aria-hidden="true">/</kbd>
            </button>
            <div className="mode" ref={mode}>
              <button className="mode-trigger" type="button" aria-expanded={modeOpen}
                aria-controls={modeOpen ? "mode-settings" : undefined} onClick={() => setModeOpen(!modeOpen)}>
                <span className="mode-dot" aria-hidden="true" />{useJev ? "Jev enabled" : "Local mode"}
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {modeOpen && <div className="mode-popover" id="mode-settings">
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
                <p>Browser AI downloads a model on first use. Jev receives a submitted command only if enabled, configured, and local AI cannot plan it.</p>
              </div>}
            </div>
          </div>
        </header>

        <main className="stage">
          <AnimatePresence initial={false}>
            {!active && !demoPlaying && <motion.div className="command-hero" key="hero"
              initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : -12 }} transition={{ duration: reducedMotion ? 0 : .2 }}>
              <p className="privacy-pill"><LockKeyhole size={13} aria-hidden="true" /> 100% in your browser. No uploads. No API keys.</p>
              <h1>Type what you want. <span>Watch the tool build itself.</span></h1>
              <p className="hero-copy">Edit images, work with PDFs, or chain several tools in one command.</p>
            </motion.div>}
          </AnimatePresence>
          <motion.section ref={surface} layout className="morph-surface" data-kind={firstTool?.input}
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
            <motion.form layout="position" className="command-form" onSubmit={submit}>
              <span className="command-glyph" data-category={firstTool?.category} aria-hidden="true">
                {chain ? <ToolIcon name="Workflow" /> : firstTool ? <ToolIcon name={firstTool.icon} /> : <Command size={21} strokeWidth={1.7} />}
              </span>
              <label className="sr-only" htmlFor="command">Describe a task</label>
              <input id="command" ref={command} autoComplete="off" maxLength={MAX_PROMPT} value={prompt}
                aria-autocomplete="list" aria-controls={suggestions.length ? "command-suggestions" : undefined}
                aria-activedescendant={selected ? "suggestion-" + selected.key : undefined}
                aria-describedby={suggestions.length ? "command-suggestion-hint" : undefined}
                onFocus={() => setCommandFocused(true)}
                onBlur={(event) => {
                  setCommandFocused(false);
                  // Keep a clicked control in place until the click reaches it.
                  if (!pointerOnControl.current || !surface.current?.contains(event.relatedTarget)) dismissSuggestions();
                }}
                onChange={(event) => { changePrompt(event.target.value); setShowSuggestions(true); }}
                placeholder={placeholder} onKeyDown={commandKey} />
              {prompt ? <>
                <button className="icon-button clear-command" type="button" aria-label="Clear command" onClick={clear}><X size={18} /></button>
                <button className="command-action" type="submit" disabled={busy || demoPlaying || !query}
                  aria-label={useJev ? "Ask Jev" : "Open tool"}>
                  <span>{busy ? "Asking…" : useJev ? "Ask Jev" : "Open"}</span>
                  {useJev ? <Sparkles size={16} aria-hidden="true" /> : <ArrowDown size={17} aria-hidden="true" />}
                </button>
              </> : <kbd className="command-shortcut">Ctrl K</kbd>}
            </motion.form>
            {suggestions.length > 0 && <><span className="sr-only" id="command-suggestion-hint">
              Use the arrow keys to browse suggestions and Enter to select.
            </span><ul id="command-suggestions" className="command-suggestions"
              role="listbox" aria-label="Command suggestions">
              {suggestions.map((item, index) => {
                const tool = toolDetails(item.tool);
                return <li key={item.key} id={"suggestion-" + item.key} role="option" aria-selected={index === highlighted}
                  onMouseDown={(event) => event.preventDefault()} onClick={() => chooseSuggestion(item)}>
                  <span className="tool-icon" data-category={tool.category}><ToolIcon name={tool.icon} size={18} /></span>
                  <span className="suggestion-copy"><strong>{item.label}</strong><small>{item.prompt ?? tool.description}</small></span>
                  <span className="category-badge" data-category={tool.category}>{tool.category}</span>
                </li>;
              })}
            </ul></>}
            {plannerProgress && <div className="planner-progress" role="status">
              <span>{plannerProgress.progress < 1 ? plannerProgress.text : "Planning on this device…"}</span>
              {plannerProgress.progress < 1 && <progress max={1} value={plannerProgress.progress} aria-label="Local AI download" />}
            </div>}

            <AnimatePresence initial={false}>
              {active && <motion.div className="morph-body" key="tool-body" layout="position"
                initial={{ opacity: 0, y: reducedMotion ? 0 : -9 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reducedMotion ? 0 : -7 }} transition={{ opacity: { duration: reducedMotion ? 0 : .18 } }}>
                <section aria-label="Workflow">
                  {waitingForMatch && unmatched === query && <p className="matching-note" role="status">Keep typing to update this tool.</p>}
                  <Workbench key={active.key} initial={active.plan} source={active.source}
                    draft={draft} onDraftChange={setDraft} blocked={waitingForMatch || demoPlaying} autoRun={autoRun} onPinPlan={pinPlan} />
                </section>
              </motion.div>}
            </AnimatePresence>
            {initialTool && active?.source === "manual" && active.plan.steps[0].tool === initialTool &&
              <div className="tool-examples">{toolDetails(initialTool).examples.map(({ prompt }) =>
                <button type="button" key={prompt} onClick={() => openExample(prompt)}>{prompt}</button>)}</div>}
            {unmatched === query && query && rankClause(query, query, draft?.kind).length > 0 && <div className="tool-examples">
              <p>Did you mean…</p>{rankClause(query, query, draft?.kind).map(({ id }) =>
                <button type="button" key={id} onClick={() => chooseTool(id)}>{toolDetails(id).title}</button>)}</div>}
            {notice && <motion.div layout="position" className="surface-notice">
              <p className={notice.error ? "notice error" : "notice"} role={notice.error ? "alert" : "status"}>{notice.text}</p>
            </motion.div>}
          </motion.section>

          <motion.div layout="position" className="stage-hints">
            {!active && !demoPlaying && <div className="examples" aria-label="Example commands">
              <button type="button" className="demo-start" onClick={() => void playDemo()}>
                <Play size={15} aria-hidden="true" />Try the demo
              </button>
              <nav className="example-filters" aria-label="Example categories">
                {exampleFilters.map((category) => <button type="button" key={category}
                  data-category={category} aria-pressed={exampleFilter === category} onClick={() => setExampleFilter(category)}>
                  {category === "All tools" ? "All examples" : category}
                </button>)}
              </nav>
              <div className="example-chips">
                {exampleCommands.filter((example) => exampleFilter === "All tools" ||
                  toolDetails(example.tool).category === exampleFilter).map((example) => {
                  const { category } = toolDetails(example.tool);
                  const Icon = categoryIcons[category];
                  return <button type="button" data-category={category} key={example.label} onClick={() => openExample(example.prompt)}>
                    <Icon size={15} aria-hidden="true" />{example.label}
                  </button>;
                })}
              </div>
            </div>}
            {demoPlaying && <button className="secondary-button" type="button" onClick={clear}>Stop demo</button>}
            {active && !demoPlaying && <div className="keyboard-hint"><kbd>Esc</kbd> clears the command
              <CornerDownLeft size={13} aria-label="Enter" /><span>{useJev ? "asks Jev" : "opens the tool"}</span></div>}
          </motion.div>
        </main>
        <footer className="footer"><LockKeyhole size={15} aria-hidden="true" /> Files stay on this device</footer>
        <ToolPalette dialog={palette} onChoose={chooseTool} />
      </div>
    </MotionConfig>
  );
}
