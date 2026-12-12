"use client";

import { setupDesktop, type StudioStart } from "./studio-link";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { FileKind, ToolId } from "@/lib/tools";
import type { MorphKit as Workspace } from "./morphkit";
import { commandPlaceholder, IdleSentence, MorphCard } from "./sentence-chrome";
import { MostUsed, useMostUsed, WorkspaceFooter, WorkspaceIntro, WorkspaceNavigation } from "./workspace-navigation";
import { HomeLinks, LazyDiscovery } from "./home-discovery";
import { IdlePreview, useFilePaste } from "./idle-preview";

const Studio=lazy(()=>import("./studio"));

type Action = "focus" | "tools";

type StarterTool = { id: ToolId; title: string; sentence: string; file?: { kind: FileKind; accept?: string } };

export function LaunchMorphKit(props: { tool?: StarterTool; stars?: number }) {
  const [start,setStart]=useState<StudioStart>();
  useEffect(()=>{
    const view=new URL(location.href).searchParams.get("studio");
    if(view)setStart({mode:view});
    const receive=(event:Event)=>setStart((event as CustomEvent<StudioStart>).detail);
    window.addEventListener("morphkit-studio",receive);
    const teardown=setupDesktop(files=>setStart({files}));
    return ()=>{teardown();window.removeEventListener("morphkit-studio",receive);};
  },[]);
  return <><Launcher {...props}/>
    {start&&<Suspense fallback={<div role="status" className="opening-studio">Opening Studio…</div>}>
      <Studio start={start} close={()=>{
        setStart(undefined);
        const url=new URL(location.href);
        if(url.searchParams.has("studio")){url.searchParams.delete("studio");history.replaceState(history.state,"",url.href);}
      }}/>
    </Suspense>}
  </>;
}

function Launcher({ tool, stars }: { tool?: StarterTool; stars?: number }) {
  const [component, setComponent] = useState<typeof Workspace>();
  const [command, setCommand] = useState("");
  const [category, setCategory] = useState("");
  const [action, setAction] = useState<Action>();
  const [files, setFiles] = useState<File[]>();
  const [shortcut, setShortcut] = useState<ToolId>();
  const { shortcuts } = useMostUsed();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(tool && !tool.file));
  const pending = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.isComposing) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault(); setAction("focus"); setLoading(true);
      } else if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey && !pending.current?.textContent) {
        event.preventDefault(); setAction("tools"); setLoading(true);
      }
    }
    const parameters = new URL(window.location.href).searchParams;
    const query = parameters.get("q");
    const input = pending.current;
    const earlyCommand = tool ? "" : input?.textContent ?? "";
    if (earlyCommand || document.activeElement === input) {
      setAction("focus");
      setCommand((earlyCommand || query || "").slice(0, 500));
      setLoading(true);
    } else if (query) {
      setCommand(query.slice(0, 500));
      setLoading(true);
    } else if (parameters.has("category") && !tool) {
      setCategory(parameters.get("category") ?? "");
      setAction("tools");
      setLoading(true);
    }
    const offline = process.env.NODE_ENV === "production" && "serviceWorker" in navigator ?
      window.setTimeout(() => {
        void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => undefined);
      }, 7500) : undefined;
    const search = window.setTimeout(() => {
      void import("@/lib/semantic-client").then(({ warmSemantic }) => warmSemantic()).catch(() => undefined);
    }, 8500);
    window.addEventListener("keydown", shortcut);
    return () => { clearTimeout(search); clearTimeout(offline); window.removeEventListener("keydown", shortcut); };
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

  useFilePaste(attach, !component);
  if (component) {
    const Loaded = component;
    return <Loaded initialTool={shortcut ?? tool?.id} initialCommand={command} initialFiles={files} activate={action} initialCategory={category} stars={stars} home={!tool} />;
  }

  function start(next: Action, value = command) {
    setAction(next); setCommand(value); setError(""); setLoading(true);
  }

  function attach(added: File[]) {
    if (!added.length) return;
    setFiles(added);
    start("focus");
  }

  const kind = tool?.file?.kind;
  return <main className="sentence-page" data-home={!tool || undefined}
    onDragOver={(event) => { if (event.dataTransfer.types.includes("Files")) event.preventDefault(); }}
    onDrop={(event) => {
      if (!event.dataTransfer.files.length) return;
      event.preventDefault();
      attach(Array.from(event.dataTransfer.files));
    }}>
    <WorkspaceNavigation onBrowse={() => { setShortcut(undefined); start("tools"); }} expanded={action === "tools"} />
    <div className="workbench" tabIndex={-1}>
    <section className="sentence-stage" aria-label="Command and tools">
      {!tool && <WorkspaceIntro />}
      {tool && <h1 className="sr-only">{tool.title}</h1>}
      <MorphCard><div className="command-row"><div className="editor-frame">
        {!command && !tool && <IdleSentence value={commandPlaceholder} />}
        <div ref={pending} className="sentence-editor" role="textbox" aria-label="Describe a task" aria-placeholder={commandPlaceholder} aria-multiline="false"
          contentEditable suppressContentEditableWarning spellCheck={false} enterKeyHint="go"
          onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault(); }}
          onFocus={() => start("focus")}
          onInput={(event) => start("focus", (event.currentTarget.textContent ?? "").slice(0, 500))}>{tool?.sentence}</div>
      </div></div>
        {!tool && !action && <IdlePreview attach={attach} />}
        {kind && action !== "tools" && <section className="sentence-controls" aria-label="Workflow">
          <input ref={picker} className="sr-only" type="file" tabIndex={-1} aria-label="Select files"
            accept={tool.file?.accept} multiple onChange={(event) => {
              attach(Array.from(event.target.files ?? [])); event.target.value = "";
            }} />
          <button className="file-well" type="button" onClick={() => picker.current?.click()}>
            <span><strong>Drop {kind === "pdfs" ? "PDFs" : kind === "audio" || kind === "video" ? kind + " files" : kind} here</strong>
              <small>or choose from your device</small></span>
          </button>
        </section>}
        {error && <p className="bar-message" role="alert">{error}</p>}
      </MorphCard>
      {!tool && !action && <HomeLinks choose={id => { setShortcut(id); start("focus", ""); }} open={(value) => start("focus", value)} />}
      {!tool && !action && <MostUsed shortcuts={shortcuts} onChoose={(id) => {
        setShortcut(id);
        start("focus", "");
      }} />}
    </section>
    </div>
    {!tool && <LazyDiscovery stars={stars} open={(value, browse) => {
      if (browse) setCategory(value);
      start(browse ? "tools" : "focus", browse ? "" : value);
      window.scrollTo(0, 0);
    }} />}
    <WorkspaceFooter />
  </main>;
}
