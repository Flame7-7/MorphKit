"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { ArrowDown, ChevronDown, Command, CornerDownLeft, Grid2X2, LockKeyhole, Play, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { classifyLocal, examples } from "@/lib/intent";
import { demoCommand, typeDemo } from "@/lib/demo";
import type { PlannerProgress } from "@/lib/local-planner";
import { planLocally, resetLocalPlanner } from "@/lib/planner-client";
import type { ToolData } from "@/lib/runner";
import { toolDetails, type ToolId } from "@/lib/tools";
import { MAX_PROMPT, parsePlan, type Plan, type Source } from "@/lib/workflow";
import { Mark, ToolIcon } from "./icons";
import { ToolPalette } from "./tool-palette";
import { Workbench } from "./workbench";

type Match = { command: string; plan: Plan; source: Source; key: string };
type Notice = { text: string; error?: boolean };

function makeMatch(command: string, plan: Plan, source: Source): Match {
  return { command, plan, source, key: JSON.stringify(plan) };
}

export function MorphKit() {
  const [prompt, setPrompt] = useState("");
  const [active, setActive] = useState<Match>();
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
  const command = useRef<HTMLInputElement>(null);
  const surface = useRef<HTMLElement>(null);
  const palette = useRef<HTMLDialogElement>(null);
  const mode = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const localRequest = useRef<{ query: string; task: Promise<Plan>; abort: AbortController } | null>(null);
  const direct = useRef("");
  const demo = useRef<AbortController | null>(null);
  const query = prompt.trim();
  const waitingForMatch = Boolean(active && active.command !== query);
  const firstTool = active && toolDetails(active.plan.steps[0].tool);
  const chain = Boolean(active && active.plan.steps.length > 1);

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
        const next = makeMatch(query, classifyLocal(query), "regex");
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
  }, [query, useAI, demoPlaying]);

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

  function clear() {
    changePrompt("");
    command.current?.focus();
  }

  function openExample(value: string) {
    changePrompt(value);
    setActive(makeMatch(value, classifyLocal(value), "regex"));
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
    setNotice(undefined);
    if (active?.command === query && active.source !== "regex") openLocal();
    else void resolveCommand();
  }

  return (
    <MotionConfig reducedMotion="user" transition={{ layout: { type: "spring", duration: 0.42, bounce: 0.16 } }}>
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
          <h1 className="sr-only">MorphKit browser tools</h1>
          <motion.section ref={surface} layout className="morph-surface" data-kind={firstTool?.input}
            data-state={chain ? "workflow" : active ? "tool" : "idle"} aria-label="Command and tools">
            <motion.form layout="position" className="command-form" onSubmit={submit}>
              <span className="command-glyph" data-category={firstTool?.category} aria-hidden="true">
                {chain ? <ToolIcon name="Workflow" /> : firstTool ? <ToolIcon name={firstTool.icon} /> : <Command size={21} strokeWidth={1.7} />}
              </span>
              <label className="sr-only" htmlFor="command">Describe a task</label>
              <input id="command" ref={command} autoComplete="off" maxLength={MAX_PROMPT} value={prompt}
                onChange={(event) => changePrompt(event.target.value)} placeholder="What do you want to do?"
                onKeyDown={(event) => {
                  if (event.key === "Escape" && !modeOpen && prompt) { event.preventDefault(); clear(); }
                }} />
              {prompt ? <>
                <button className="icon-button clear-command" type="button" aria-label="Clear command" onClick={clear}><X size={18} /></button>
                <button className="command-action" type="submit" disabled={busy || demoPlaying || !query}
                  aria-label={useJev ? "Ask Jev" : "Open tool"}>
                  <span>{busy ? "Asking…" : useJev ? "Ask Jev" : "Open"}</span>
                  {useJev ? <Sparkles size={16} aria-hidden="true" /> : <ArrowDown size={17} aria-hidden="true" />}
                </button>
              </> : <kbd className="command-shortcut">Ctrl K</kbd>}
            </motion.form>
            {plannerProgress && <div className="planner-progress" role="status">
              <span>{plannerProgress.progress < 1 ? plannerProgress.text : "Planning on this device…"}</span>
              {plannerProgress.progress < 1 && <progress max={1} value={plannerProgress.progress} aria-label="Local AI download" />}
            </div>}

            <AnimatePresence initial={false}>
              {active && <motion.div className="morph-body" key="tool-body" layout="position"
                initial={{ opacity: 0, y: -9 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -7 }} transition={{ duration: 0.18 }}>
                <section aria-label="Workflow">
                  {waitingForMatch && unmatched === query && <p className="matching-note" role="status">Keep typing to update this tool.</p>}
                  {chain && <ol className="pipeline" aria-label="Matched steps">
                    <AnimatePresence initial={false}>
                      {active.plan.steps.map((step, index) => {
                        const tool = toolDetails(step.tool);
                        return <motion.li layout="position" key={step.tool + index} initial={{ opacity: 0, scale: .88 }}
                          animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .88 }} transition={{ duration: .17 }}>
                          <ToolIcon name={tool.icon} size={14} />{tool.title}
                        </motion.li>;
                      })}
                    </AnimatePresence>
                  </ol>}
                  <Workbench key={active.key} initial={active.plan} source={active.source}
                    draft={draft} onDraftChange={setDraft} blocked={waitingForMatch || demoPlaying} autoRun={autoRun} onPinPlan={pinPlan} />
                </section>
              </motion.div>}
            </AnimatePresence>
            {notice && <motion.div layout="position" className="surface-notice">
              <p className={notice.error ? "notice error" : "notice"} role={notice.error ? "alert" : "status"}>{notice.text}</p>
            </motion.div>}
          </motion.section>

          <motion.div layout="position" className="stage-hints">
            {!active && !demoPlaying && <div className="examples" aria-label="Example commands">
              <button type="button" className="demo-start" onClick={() => void playDemo()}>
                <Play size={15} aria-hidden="true" />Try the demo
              </button>
              <span>Try</span>
              {examples.map((example) => <button type="button" key={example.label} onClick={() => openExample(example.prompt)}>
                <ToolIcon name={example.icon} size={15} />{example.label}
              </button>)}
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
