"use client";

import { useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import type { Plan, Source } from "@/lib/workflow";
import type { SentenceNode } from "./sentence-model";
import { commandPlaceholder, IdleSentence } from "./sentence-chrome";

type Selection = [anchor: number, focus: number];
export type SentenceSnapshot = { plan: Plan; source: Source };
export type SentenceHistory = { checkpoint: () => void };
type Edit = { text: string; selection: Selection; snapshot?: SentenceSnapshot };
type RenderedPart = { node: Element; children: Node[]; text?: string };

function modelLength(part: Node) {
  if (part instanceof HTMLElement && part.contentEditable === "false") return (part.dataset.source ?? "").length;
  return part.textContent?.length ?? 0;
}

function offset(editor: HTMLElement, point: Node, index: number) {
  const pieces = [...editor.childNodes];
  if (point === editor) return pieces.slice(0, index).reduce((size, part) => size + modelLength(part), 0);
  let size = 0;
  for (const part of pieces) {
    const length = modelLength(part);
    if (part.contains(point)) {
      if (part instanceof Text) return size + index;
      if (part instanceof HTMLElement && part.contentEditable === "false") return size + length;
      const range = document.createRange();
      range.setStart(part, 0);
      range.setEnd(point, index);
      return size + range.toString().length;
    }
    size += length;
  }
  return size;
}

function currentSelection(editor: HTMLElement): Selection | undefined {
  const selection = getSelection();
  if (!selection?.anchorNode || !selection.focusNode ||
      !editor.contains(selection.anchorNode) || !editor.contains(selection.focusNode)) return;
  return [
    offset(editor, selection.anchorNode, selection.anchorOffset),
    offset(editor, selection.focusNode, selection.focusOffset),
  ];
}

function restoreSelection(editor: HTMLElement, saved: Selection) {
  function point(target: number): [Node, number] {
    let remaining = target;
    for (const [index, part] of [...editor.children].entries()) {
      const length = (part.getAttribute("data-source") ?? "").length;
      if (remaining <= length) {
        const node = part.firstChild;
        if (part.getAttribute("contenteditable") !== "false" && node?.nodeType === Node.TEXT_NODE) {
          return [node, Math.min(remaining, node.textContent?.length ?? 0)];
        }
        if (remaining === 0) return [editor, index];
        return [editor, index + 1];
      }
      remaining -= length;
    }
    return [editor, editor.childNodes.length];
  }
  const [anchor, position] = point(saved[0]);
  const [focus, end] = point(saved[1]);
  getSelection()?.setBaseAndExtent(anchor, position, focus, end);
}

function plainText(value: string) {
  return value.replace(/[\r\n\t]+/g, " ").replaceAll("\u200b", "");
}

export function SentenceEditor({ editor, text, nodes, idle, maxLength, disabled, activeDescendant, progress,
  snapshot, history, onEdit, onKey, renderToken }: {
  editor: RefObject<HTMLDivElement | null>;
  text: string;
  nodes: SentenceNode[];
  idle?: string;
  maxLength: number;
  disabled?: boolean;
  activeDescendant?: string;
  progress?: { step: number; fraction: number };
  snapshot?: SentenceSnapshot;
  history: RefObject<SentenceHistory | null>;
  onEdit: (value: string, snapshot?: SentenceSnapshot, pasted?: boolean) => void;
  onKey?: (event: KeyboardEvent<HTMLDivElement>) => void;
  renderToken?: (node: SentenceNode) => ReactNode;
}) {
  const [engaged, setEngaged] = useState(false);
  const before = useRef<Edit[]>([]);
  const after = useRef<Edit[]>([]);
  const caret = useRef<Selection | undefined>(undefined);
  const composing = useRef(false);
  const beforeComposition = useRef<Selection | undefined>(undefined);
  const rendered = useRef<RenderedPart[]>([]);
  const renderedNodes = useRef(nodes);
  const model = composing.current ? renderedNodes.current : nodes;
  const selectionToRestore = caret.current;
  if (!composing.current) renderedNodes.current = nodes;

  function remember(selection: Selection) {
    before.current.push({ text, selection, snapshot });
    if (before.current.length > 100) before.current.shift();
    after.current = [];
  }

  useImperativeHandle(history, () => ({
    checkpoint: () => remember(caret.current ?? [text.length, text.length]),
  }));

  useLayoutEffect(() => {
    const root = editor.current;
    if (root && !composing.current && root === document.activeElement && selectionToRestore) {
      restoreSelection(root, selectionToRestore);
    }
    if (root && !composing.current) rendered.current = [...root.children].map((node) => ({
      node, children: [...node.childNodes], text: node.firstChild instanceof Text ? node.firstChild.data : undefined,
    }));
  }, [editor, model, selectionToRestore]);

  useLayoutEffect(() => {
    const root = editor.current;
    if (!root) return;

    function range(): Selection {
      return currentSelection(root!) ?? caret.current ?? [text.length, text.length];
    }

    function replace(value: string, selection = range(), pasted = false) {
      const [start, end] = [...selection].sort((a, b) => a - b);
      const insert = plainText(value).slice(0, Math.max(0, maxLength - (text.length - end + start)));
      const next = text.slice(0, start) + insert + text.slice(end);
      caret.current = [start + insert.length, start + insert.length];
      if (next !== text) {
        remember(selection);
        onEdit(next, undefined, pasted);
      }
    }

    function restoreEdit(redo: boolean) {
      const stack = redo ? after.current : before.current;
      const entry = stack.pop();
      if (!entry) return;
      (redo ? before.current : after.current).push({ text, selection: range(), snapshot });
      caret.current = entry.selection;
      onEdit(entry.text, entry.snapshot);
    }

    function input(event: InputEvent) {
      if (event.target !== root || event.isComposing || composing.current || !event.cancelable) return;
      const type = event.inputType;
      if (type === "historyUndo" || type === "historyRedo") {
        event.preventDefault();
        restoreEdit(type === "historyRedo");
      } else if (type.startsWith("insert")) {
        event.preventDefault();
        if (type !== "insertParagraph" && type !== "insertLineBreak") replace(event.data ?? event.dataTransfer?.getData("text/plain") ?? "");
      } else if (type.startsWith("delete")) {
        event.preventDefault();
        const [start, end] = range();
        if (start !== end) { replace("", [start, end]); return; }
        if (type.endsWith("Backward")) {
          const remove = type === "deleteWordBackward" ? /\s*\S+\s*$/.exec(text.slice(0, start))?.[0].length
            : Array.from(text.slice(0, start)).at(-1)?.length;
          replace("", [start - (remove ?? 0), start]);
        } else if (type.endsWith("Forward")) {
          const remove = type === "deleteWordForward" ? /^\s*\S+/.exec(text.slice(start))?.[0].length
            : Array.from(text.slice(start))[0]?.length;
          replace("", [start, start + (remove ?? 0)]);
        }
      }
    }

    function paste(event: ClipboardEvent) {
      if (event.target !== root) return;
      event.preventDefault();
      replace(event.clipboardData?.getData("text/plain") ?? "", range(), true);
    }

    function key(event: globalThis.KeyboardEvent) {
      if (event.isComposing || composing.current || !(event.ctrlKey || event.metaKey) ||
        event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
      if (event.key.toLowerCase() === "z" || event.key.toLowerCase() === "y") {
        event.preventDefault();
        restoreEdit(event.shiftKey || event.key.toLowerCase() === "y");
      }
    }

    function track() {
      if (document.activeElement !== root || composing.current) return;
      const selection = currentSelection(root!);
      if (selection) caret.current = selection;
    }

    function synchronize(event?: Event) {
      if (event && event.target !== root) return;
      if (composing.current || document.activeElement !== root) return;
      const value = plainText([...root!.childNodes].map((node) => {
        if (node instanceof HTMLElement && node.contentEditable === "false") return node.dataset.source ?? "";
        return node.textContent ?? "";
      }).join("")).slice(0, maxLength);
      const selection = currentSelection(root!) ?? [value.length, value.length];
      caret.current = [Math.min(selection[0], value.length), Math.min(selection[1], value.length)];
      // An IME may replace a whole selected span. Restore the DOM React owns before applying the new model.
      for (const { node, children, text: previous } of rendered.current) {
        if (children[0] instanceof Text && previous !== undefined) children[0].data = previous;
        if (children.length !== node.childNodes.length || children.some((child, index) => node.childNodes[index] !== child)) {
          node.replaceChildren(...children);
        }
      }
      const parts = rendered.current.map(({ node }) => node);
      if (parts.length !== root!.childNodes.length || parts.some((node, index) => root!.childNodes[index] !== node)) {
        root!.replaceChildren(...parts);
      }
      if (value !== text) {
        remember(beforeComposition.current ?? [text.length, text.length]);
        onEdit(value);
      } else {
        restoreSelection(root!, caret.current);
      }
    }

    function startComposition() {
      beforeComposition.current = range();
      composing.current = true;
    }
    function endComposition() {
      composing.current = false;
      synchronize();
      beforeComposition.current = undefined;
    }
    root.addEventListener("beforeinput", input);
    root.addEventListener("input", synchronize);
    root.addEventListener("paste", paste);
    root.addEventListener("keydown", key);
    root.addEventListener("compositionstart", startComposition);
    root.addEventListener("compositionend", endComposition);
    document.addEventListener("selectionchange", track);
    return () => {
      root.removeEventListener("beforeinput", input);
      root.removeEventListener("input", synchronize);
      root.removeEventListener("paste", paste);
      root.removeEventListener("keydown", key);
      root.removeEventListener("compositionstart", startComposition);
      root.removeEventListener("compositionend", endComposition);
      document.removeEventListener("selectionchange", track);
    };
  });

  return <div className="editor-frame">
    {!text && <IdleSentence value={engaged ? commandPlaceholder : idle ?? commandPlaceholder} /> }
    <div className="sentence-editor" ref={editor} role="textbox" aria-label="Describe a task"
      aria-multiline="false" aria-placeholder={commandPlaceholder} aria-readonly={disabled || undefined}
      aria-controls={activeDescendant ? "command-suggestions" : undefined} aria-activedescendant={activeDescendant}
      contentEditable={!disabled} suppressContentEditableWarning spellCheck={false} autoCapitalize="off" enterKeyHint="go"
      onFocus={(event) => { if (event.target === editor.current) setEngaged(true); }}
      onBlur={(event) => { if (event.target === editor.current) setEngaged(false); }}
      onKeyDown={(event) => {
        if (event.target === editor.current && !event.nativeEvent.isComposing && !composing.current) onKey?.(event);
      }}>
      {model.map((node, index) => {
        const token = node.type === "field" || node.type === "files";
        const fill = progress && node.step <= progress.step ? node.step < progress.step ? 1 : progress.fraction : undefined;
        const key = node.type === "field" ? "field:" + node.step + ":" + node.name : node.type + ":" + index;
        return <span key={key} data-source={node.source}
          className={node.type === "connector" ? "step-connector" : undefined}
          data-fill={fill !== undefined || undefined} style={fill !== undefined ? { "--fill": fill } as CSSProperties : undefined}
          contentEditable={token || node.type === "connector" ? false : undefined}>
          {token ? renderToken?.(node) : node.type === "connector" ? ", " : node.source}
        </span>;
      })}
    </div>
  </div>;
}
