"use client";

import { useEffect, useState } from "react";
import type { ToolId } from "@/lib/tools";
import type { MorphKit as Workspace } from "./morphkit";
import { starterCommands } from "./starter-commands";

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

  return <main className="workspace">
    <form className="launch-form" onSubmit={(event) => { event.preventDefault(); start("focus"); }}>
      <label htmlFor="launch-command">Type what you want to do</label>
      <input id="launch-command" aria-label="Describe a task" autoComplete="off" value={command || (tool?.title ?? "")}
        placeholder="Resize images to 800px wide" maxLength={500}
        onFocus={() => start("focus")} onChange={(event) => start("focus", event.target.value)} />
    </form>
    {tool ? <div className="launch-info"><h1>{tool.title}</h1><p>{tool.description}</p>
      {tool.examples.map((example) => <button type="button" key={example} onClick={() => start("focus", example)}>{example}</button>)}</div> :
      <div className="launch-examples" aria-label="Example commands">
        {starterCommands.map(([label, example]) => <button className="link-button" type="button" key={label} onClick={() => start("focus", example)}>{label}</button>)}
        <button className="link-button" type="button" onClick={() => start("demo")}>Try the demo</button>
      </div>}
    <div className="workspace-links"><button type="button" className="link-button" aria-haspopup="dialog" onClick={() => start("tools")}>Browse all {total} tools</button></div>
    {error && <p role="alert">{error}</p>}
  </main>;
}
