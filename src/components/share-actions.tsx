"use client";

import { useState } from "react";
import type { ToolResult } from "@/lib/runner";

export function ShareActions({ command, result }: { command: string; result?: ToolResult }) {
  const [status, setStatus] = useState("");
  const shareData = result?.kind === "text" ? { text: result.text } : result ? { files: result.files } : undefined;
  const canShare = shareData && typeof navigator !== "undefined" && navigator.canShare?.(shareData);
  async function copy() {
    const url = new URL("/", location.origin);
    url.searchParams.set("q", command);
    try { await navigator.clipboard.writeText(url.href); setStatus("Link copied"); }
    catch { setStatus("Clipboard unavailable"); }
  }
  return <div className="share-actions">
    <button type="button" className="quiet" onClick={() => void copy()}>Copy link to this command</button>
    {canShare && shareData && <button type="button" className="quiet" onClick={() => {
      void navigator.share(shareData).catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) setStatus("Sharing unavailable");
      });
    }}>Share result</button>}
    <span role="status">{status}</span>
  </div>;
}
