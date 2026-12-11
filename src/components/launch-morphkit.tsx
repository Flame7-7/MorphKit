"use client";

import { useEffect, useRef, useState } from "react";
import type { ToolId } from "@/lib/tools";
import type { MorphKit as Workspace } from "./morphkit";
import { commandPlaceholder, IdleSentence, MorphCard, useIdleSentence } from "./sentence-chrome";
import { MostUsed, useMostUsed, WorkspaceFooter, WorkspaceNavigation } from "./workspace-navigation";

type Action = "focus" | "tools";

export function LaunchMorphKit({ tool }: { tool?: { id: ToolId; title: string; sentence: string } }) {
  const [component, setComponent] = useState<typeof Workspace>();
  const [command, setCommand] = useState("");
  const [action, setAction] = useState<Action>();
  const [files, setFiles] = useState<File[]>();
  const [shortcut, setShortcut] = useState<ToolId>();
  const { shortcuts } = useMostUsed();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(tool));
  const idle = useIdleSentence(!action && !tool);
  const pending = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.isComposing) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault(); setAction("focus"); setLoading(true);
      } else if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey && !pending.current?.textContent) {
        event.preventDefault(); setAction("tools"); setLoading(true);
      }
    }
    const query = new URL(window.location.href).searchParams.get("q");
    const input = pending.current;
    const earlyCommand = tool ? "" : input?.textContent ?? "";
    if (earlyCommand || document.activeElement === input) {
      setAction("focus");
      setCommand((earlyCommand || query || "").slice(0, 500));
      setLoading(true);
    } else if (query) {
      setCommand(query.slice(0, 500));
      setLoading(true);
    }
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => undefined);
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [tool]);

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

  if (component) {
    const Loaded = component;
    return <Loaded initialTool={shortcut ?? tool?.id} initialCommand={command} initialFiles={files} activate={action} />;
  }

  function start(next: Action, value = command) {
    setAction(next); setCommand(value); setError(""); setLoading(true);
  }

  return <main className="sentence-page"
    onDragOver={(event) => { if (event.dataTransfer.types.includes("Files")) event.preventDefault(); }}
    onDrop={(event) => {
      if (!event.dataTransfer.files.length) return;
      event.preventDefault();
      setFiles(Array.from(event.dataTransfer.files));
      start("focus");
    }}>
    <WorkspaceNavigation onBrowse={() => { setShortcut(undefined); start("tools"); }} expanded={action === "tools"} />
    <div className="workbench" tabIndex={-1}>
    <section className="sentence-stage" aria-label="Command and tools">
      {tool && <h1 className="sr-only">{tool.title}</h1>}
      <MorphCard><div className="command-row"><div className="editor-frame">
        {!command && !tool && <IdleSentence value={action ? commandPlaceholder : idle} />}
        <div ref={pending} className="sentence-editor" role="textbox" aria-label="Describe a task" aria-placeholder={commandPlaceholder} aria-multiline="false"
          contentEditable suppressContentEditableWarning spellCheck={false} enterKeyHint="go"
          onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault(); }}
          onFocus={() => start("focus")}
          onInput={(event) => start("focus", (event.currentTarget.textContent ?? "").slice(0, 500))}>{tool?.sentence}</div>
      </div></div>
        {error && <p className="bar-message" role="alert">{error}</p>}
      </MorphCard>
      {!tool && !action && <MostUsed shortcuts={shortcuts} onChoose={(id) => {
        setShortcut(id);
        start("focus", "");
      }} />}
    </section>
    </div>
    <WorkspaceFooter />
  </main>;
}
