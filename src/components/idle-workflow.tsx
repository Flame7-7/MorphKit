"use client";

import { useEffect, useState } from "react";
import { runWorkflow, type ToolData } from "@/lib/runner";
import type { ToolId } from "@/lib/tools";

const demos: { command: string; tool: ToolId; options?: Record<string, string>; input: ToolData }[] = [
  { command: "5 km to miles", tool: "unitLength", options: { from: "km", to: "mi" }, input: { kind: "text", text: "5" } },
  { command: "uuid", tool: "generateUuid", input: { kind: "none" } },
  { command: "format json", tool: "jsonFormat", input: { kind: "text", text: '{"local":true}' } },
  { command: "make this lowercase", tool: "textLowercase", input: { kind: "text", text: "HELLO MORPHKIT" } },
];

export function IdleWorkflow() {
  const [frame, setFrame] = useState({ command: "", output: "", video: false });
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const wait = (ms: number) => new Promise<void>((resolve) => { timer = setTimeout(resolve, ms); });
    async function play() {
      let seed = 137;
      while (!stopped) {
        for (const { command, tool, options, input } of demos) {
          for (let length = 1; length <= command.length; length++) {
            if (stopped) return;
            setFrame({ command: command.slice(0, length), output: "", video: false });
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            await wait(57 + seed % 68);
          }
          const result = await runWorkflow({ steps: [{ tool, options: options ?? {} }] }, input);
          if (stopped) return;
          if (result.kind === "text") setFrame({ command, output: result.text, video: false });
          await wait(2400);
        }
        if (stopped) return;
        setFrame({ command: "Remove the background", output: "", video: true });
        await wait(6000);
      }
    }
    void play().catch(() => { if (!stopped) setFrame({ command: "", output: "", video: false }); });
    return () => { stopped = true; clearTimeout(timer); };
  }, []);
  if (!frame.command) return null;
  return <div className="idle-workflow" aria-hidden="true" data-idle-demo>
    <div className="idle-demo-command">{frame.command}<span /></div>
    <div className="idle-demo-result" data-revealed={Boolean(frame.output || frame.video)}>
      {frame.video ? <><video autoPlay muted loop playsInline src="/demo/background-preview.mp4" /><small>Sped up</small></>
        : <output>{frame.output}</output>}
    </div>
  </div>;
}
