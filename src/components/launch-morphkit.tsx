"use client";

import { useEffect, useState } from "react";
import type { ToolId } from "@/lib/tools";
import type { MorphKit as Workspace } from "./morphkit";
import { CommandMark, StudioExamples, StudioHeader, StudioHero } from "./studio-chrome";

type Action = "focus" | "tools" | "demo";

export function LaunchMorphKit({ total, tool }: { total: number; tool?: { id: ToolId; title: string; description: string; examples: string[] } }) {
  const [component, setComponent] = useState<typeof Workspace>();
  const [command, setCommand] = useState("");
  const [action, setAction] = useState<Action>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(tool));

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault(); setAction("focus"); setLoading(true);
      } else if (event.key === "/" && !(event.target instanceof HTMLInputElement)) {
        event.preventDefault(); setAction("tools"); setLoading(true);
      }
    }
    const query = new URL(window.location.href).searchParams.get("q");
    if (query) { setCommand(query.slice(0, 500)); setLoading(true); }
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => undefined);
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  useEffect(() => {
    if (!loading) return;
    let mounted = true;
    void import("./morphkit").then(({ MorphKit }) => {
      if (mounted) setComponent(() => MorphKit);
    }).catch(() => {
      if (mounted) { setLoading(false); setError("The toolbox could not load. Try opening it again."); }
    });
    return () => { mounted = false; };
  }, [loading]);

  function start(next: Action, value = command) {
    setAction(next); setCommand(value); setError(""); setLoading(true);
  }

  if (component) {
    const Loaded = component;
    return <Loaded initialTool={tool?.id} initialCommand={command} activate={action} />;
  }

  return <main className="workspace" data-view={tool ? "tool" : "home"}>
    <StudioHeader total={total} onBrowse={() => start("tools")} />
    {!tool && <StudioHero onDemo={() => start("demo")} />}
    <form className="command-form" onSubmit={(event) => { event.preventDefault(); start("focus"); }}>
      <label htmlFor="launch-command">Type what you want to do</label>
      <div className="command-input">
        <CommandMark />
        <input id="launch-command" aria-label="Describe a task" autoComplete="off" value={command || (tool?.title ?? "")}
          placeholder="Resize images to 800px wide" maxLength={500}
          onFocus={() => start("focus")} onChange={(event) => start("focus", event.target.value)} />
        <kbd className="command-key" aria-hidden="true">Ctrl K</kbd>
      </div>
    </form>
    {tool ? <div className="launch-info"><h1>{tool.title}</h1><p>{tool.description}</p>
      {tool.examples.map((example) => <button type="button" key={example} onClick={() => start("focus", example)}>{example}</button>)}</div> :
      <StudioExamples onExample={(example) => start("focus", example)} />}
    {error && <p role="alert">{error}</p>}
  </main>;
}
