"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_SOURCE } from "@/lib/studio-text";
import { renderDocument, textPdf } from "@/lib/studio-document";
import type { Project } from "./text-studio";

export default function Documents({source, change, save}: Project) {
  const editor = useRef<HTMLTextAreaElement>(null);
  const [render, preview] = useState<{source:string; html:string; text:string}>();
  const [problem, warn] = useState("");
  const [message, say] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      try { preview({source,...renderDocument(source)}); warn(""); }
      catch (e) { warn(e instanceof Error ? e.message : "Could not render this document."); }
    }, 150);
    return () => clearTimeout(timer);
  },[source]);
  const ready = render?.source === source ? render : undefined;
  function insert(prefix:string,suffix:string) {
    const field = editor.current;
    if (!field || source.length+prefix.length+suffix.length>MAX_SOURCE) return;
    const {selectionStart:a,selectionEnd:b} = field;
    change(source.slice(0,a)+prefix+source.slice(a,b)+suffix+source.slice(b));
    requestAnimationFrame(()=>{field.focus();field.setSelectionRange(a+prefix.length,b+prefix.length);});
  }
  async function run(job:()=>Promise<void>) {
    setBusy(true); say("");
    try { await job(); }
    catch (error) { say(error instanceof Error ? error.message : "Could not finish this conversion."); }
    finally { setBusy(false); }
  }
  function append(value:string) {
    if (!value.trim()) throw new Error("No readable text found.");
    if (value.length > MAX_SOURCE) throw new Error("The converted text exceeds 200,000 characters.");
    change(value);
  }
  return <section className="tb-stack" aria-label="Document editor">
    <div className="tb-row">
      <button type="button" disabled={busy} onClick={()=>insert("## ","")}>Heading</button>
      <button type="button" disabled={busy} onClick={()=>insert("**","**")}>Bold</button>
      <button type="button" disabled={busy} onClick={()=>insert("- ","")}>List</button>
      <button type="button" disabled={busy || !source} onClick={()=>run(async()=>{
        const {run:convert} = await import("@/lib/developer-extras");
        const result = await convert({tool:"htmlToMarkdown",options:{}},{kind:"text",text:source});
        if (result.kind==="text") append(result.text);
      })}>HTML to Markdown</button>
      <label className="pick-files">Insert scanned text
        <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,.pdf" disabled={busy}
          onChange={e=>{
            const file = e.target.files?.[0]; e.target.value="";
            if (file) void run(async()=>{
              if (file.size>24*1024*1024) throw new Error("Choose a scan up to 24 MiB.");
              const ocr = await import("@/lib/ocr-tools");
              const value = /\.pdf$/i.test(file.name) ? await ocr.readPdfs([file]) : await ocr.readImages([file]);
              if (!value.trim()) throw new Error("No readable text found in the scan.");
              append([source,value].filter(Boolean).join("\n\n"));
            });
          }} />
      </label>
    </div>
    <div className="tb-split">
      <label className="tb-field">Markdown
        <textarea ref={editor} value={source} disabled={busy} maxLength={MAX_SOURCE} rows={14}
          onChange={e=>change(e.target.value)} placeholder="# A new document" />
      </label>
      <div className="tb-field">Preview
        {problem ? <p role="alert">{problem}</p> :
          <article className="tb-pane tb-markdown" aria-label="Markdown preview"
            dangerouslySetInnerHTML={{__html:render?.html || ""}} />}
      </div>
    </div>
    <small>{source.trim().split(/\s+/).filter(Boolean).length} words · Links and images show as text. Scan recognition uses English.</small>
    <div className="tb-row">
      <button type="button" disabled={busy || !source} onClick={()=>save("document.md",source,"text/markdown")}>Export Markdown</button>
      <button type="button" disabled={busy || !ready?.html} onClick={()=>ready && save("document.html",
        '<!doctype html><html lang="en"><meta charset="utf-8"><title>Document</title><body>'+ready.html+"</body></html>","text/html")}>Export HTML</button>
      <button type="button" disabled={busy || !ready?.text} onClick={()=>ready && save("document.txt",ready.text)}>Export text</button>
      <button type="button" disabled={busy || !ready?.text} onClick={()=>ready && run(async()=>{
        save("document.pdf",await textPdf(ready.text),"application/pdf");
      })}>Export plain PDF</button>
      {(busy || message) && <small role="status">{busy ? "Working on this device…" : message}</small>}
    </div>
  </section>;
}
