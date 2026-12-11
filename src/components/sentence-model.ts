import { classifyLocal, splitPrompt, stepFromClause } from "@/lib/intent";
import { kindLabels, toolDetails, type FileKind, type Kind, type ToolId } from "@/lib/tools";
import { parsePlan, type Plan } from "@/lib/workflow";
import type { Field } from "@/tools/types";

type Span = { start: number; end: number; step: number; source: string };
export type FieldToken = Span & { type: "field"; name: string; field: Field; value: string | number | undefined; unit: string };
export type SentenceNode = FieldToken | Span & { type: "text" | "connector" | "files" };

const fileWords: Record<FileKind, RegExp> = {
  images: /\b(?:(?:this|these|my|the|some)\s+)?(?:photos?|images?|pictures?)\b/i,
  pdfs: /\b(?:(?:this|these|my|the|some)\s+)?pdfs?\b/i,
  video: /\b(?:(?:this|these|my|the|some)\s+)?(?:videos?|clips?)\b/i,
  audio: /\b(?:(?:this|these|my|the|some)\s+)?(?:audio(?: files?)?|recordings?)\b/i,
  files: /\b(?:(?:this|these|my|the|some)\s+)?files?\b/i,
};

export function isFileKind(kind: Kind): kind is FileKind {
  return Object.hasOwn(fileWords, kind);
}

export function starterSentence(id: ToolId) {
  const tool = toolDetails(id);
  return tool.examples[0]?.prompt || tool.title;
}

export function starterPlan(id: ToolId) {
  const tool = toolDetails(id);
  const step = stepFromClause(id, starterSentence(id));
  return parsePlan({ steps: [{ ...step, options: { ...step.options, ...tool.examples[0]?.options } }] });
}

function quotedParts(source: string) {
  return [...source.matchAll(/"((?:\\.|[^"\\])*)"|‘([^’]*)’|“([^”]*)”|(?<![\p{L}\p{N}])'((?:\\.|[^'\\])*)'/gu)]
    .map((match) => ({ match, value: (match.slice(1).find((part) => part !== undefined) ?? "").replace(/\\(["'\\])/g, "$1") }));
}

export function scoreSentence(prompt: string, input?: Kind) {
  const plan = classifyLocal(prompt, input);
  if (!/["'“‘]/u.test(prompt)) return plan;
  const clauses = splitPrompt(prompt);
  const steps = plan.steps.map((step, index) => {
    const fields = Object.entries(toolDetails(step.tool).fields).filter(([, field]) => field.type === "text");
    const quotes = quotedParts(clauses[index] ?? "");
    if (!fields.length || fields.length !== quotes.length ||
        fields.some(([name, field]) => step.options[name] !== field.default)) return step;
    const options = { ...step.options };
    fields.forEach(([name], position) => { options[name] = quotes[position].value; });
    return { ...step, options };
  });
  return parsePlan({ steps });
}

function units(label: string) {
  if (label.includes("%")) return "%";
  if (/pixels/i.test(label)) return "px";
  if (/degrees/i.test(label)) return "°";
  if (/seconds/i.test(label)) return "s";
  if (/kilobytes|\bKB\b/i.test(label)) return "KB";
  return "";
}

function wordsForField(source: string, field: Field, value: string | number | undefined, explicit: boolean) {
  if (value === undefined || value === "") return [];
  if (field.type === "number") {
    return [...source.matchAll(/(?<![\p{L}\d])[-+]?\d+(?![\d:]|\.\d)(?:\s*(?:pixels?\b|px\b|per\s*cent\b|%|degrees?\b|°|seconds?\b|secs?\b|s\b|k(?:ilo)?bytes?\b|kb\b))?/giu)]
      .filter((match) => Number.parseInt(match[0], 10) === value);
  }
  if (field.type === "text") {
    const quoted = quotedParts(source).filter((part) => part.value === value).map((part) => part.match);
    if (quoted.length || !explicit) return quoted;
  }
  const escaped = String(value).replace(/[.*+?^$\x7B\x7D()|[\]\\]/g, "\\$&");
  return [...source.matchAll(new RegExp("(?<![\\p{L}\\d])" + escaped + "(?![\\p{L}\\d])", "giu"))];
}

export function sentenceNodes(prompt: string, plan?: Plan) {
  const nodes: SentenceNode[] = [];
  const add = (type: "text" | "connector", start: number, end: number, step: number) => {
    if (end > start) nodes.push({ type, start, end, step, source: prompt.slice(start, end) });
  };
  if (!plan) { add("text", 0, prompt.length, 0); return nodes; }

  let clauses: string[];
  try { clauses = splitPrompt(prompt); }
  catch { clauses = [prompt]; }
  if (clauses.length !== plan.steps.length) {
    clauses = plan.steps.map((_, index) => index === 0 ? prompt : "");
  }

  let cursor = 0;
  plan.steps.forEach(({ tool, options }, step) => {
    const metadata = toolDetails(tool);
    const clause = clauses[step] ?? "";
    const start = Math.max(cursor, prompt.indexOf(clause, cursor));
    const end = start + clause.length;
    add(step ? "connector" : "text", cursor, start, step);
    const tokens: SentenceNode[] = [];
    if (step === 0 && isFileKind(metadata.input)) {
      const match = fileWords[metadata.input].exec(clause);
      const at = match ? start + match.index : end;
      tokens.push({ type: "files", start: at, end: at + (match?.[0].length ?? 0), step, source: match?.[0] ?? "" });
    }
    const parsed = metadata.parseOptions?.(clause) ?? {};
    const priority = Object.entries(metadata.fields).sort(([keyA], [keyB]) => Number(Object.hasOwn(parsed, keyB)) - Number(Object.hasOwn(parsed, keyA)));
    for (const [name, field] of priority) {
      const value = options[name];
      const explicit = Object.hasOwn(parsed, name);
      const match = wordsForField(clause, field, value, explicit).find((part) => {
        const from = start + part.index;
        return !tokens.some((item) => item.start < from + part[0].length && item.end > from);
      });
      // A model can infer a value from wording that has no literal span in the sentence.
      if (match || value !== undefined && (value !== field.default || explicit)) {
        const from = match ? start + match.index : end;
        tokens.push({ type: "field", name, field, value, unit: units(field.label), step,
          start: from, end: from + (match?.[0].length ?? 0), source: match?.[0] ?? "" });
      }
    }
    tokens.sort((a, b) => a.start - b.start || b.end - a.end);
    let part = start;
    for (const token of tokens) {
      add("text", part, token.start, step);
      nodes.push(token);
      part = token.end;
    }
    add("text", part, end, step);
    cursor = end;
  });
  add("text", cursor, prompt.length, plan.steps.length - 1);
  return nodes;
}

export function displayValue(token: FieldToken) {
  if (token.value === undefined || token.value === "") return token.field.label;
  if (token.field.type !== "number") return token.source && token.field.type === "select" ? token.source : String(token.value);
  return String(token.value) + (token.unit === "%" || token.unit === "°" ? token.unit : token.unit ? " " + token.unit : "");
}

export function replaceValue(token: FieldToken, value: string | number | undefined) {
  if (!token.source || value === undefined) return token.source;
  if (token.field.type === "number") return token.source.replace(/[-+]?\d+/, String(value));
  if (token.field.type === "text") {
    return /^["'“‘]/u.test(token.source) ? token.source[0] + value + token.source.slice(-1) : String(value);
  }
  return optionLabel(String(value));
}

const formatLabels: ReadonlyMap<string, string> = new Map([
  ["webp", "WebP"], ["webm", "WebM"], ["png", "PNG"], ["jpeg", "JPEG"], ["gif", "GIF"],
  ["avif", "AVIF"], ["bmp", "BMP"], ["ico", "ICO"], ["mp4", "MP4"], ["mp3", "MP3"],
  ["wav", "WAV"], ["flac", "FLAC"], ["ogg", "OGG"], ["pdf", "PDF"], ["csv", "CSV"],
  ["json", "JSON"], ["xml", "XML"], ["yaml", "YAML"], ["tsv", "TSV"],
  ["code128", "Code 128"], ["ean13", "EAN-13"],
]);

export function optionLabel(value: string) {
  return formatLabels.get(value) ?? value;
}

export function filesKind(files: File[]): FileKind {
  const kinds = files.map(({ type, name }) => {
    if (type === "application/pdf" || /\.pdf$/i.test(name)) return "pdfs";
    if (/^image\/(?:png|jpeg|webp|avif|gif|bmp)$/.test(type) || /\.(?:png|jpe?g|webp|avif|gif|bmp)$/i.test(name)) return "images";
    if (type.startsWith("video/") || /\.(?:mp4|webm|mov|m4v|mkv|avi)$/i.test(name)) return "video";
    if (type.startsWith("audio/") || /\.(?:mp3|wav|ogg|m4a|opus|flac)$/i.test(name)) return "audio";
    return "files";
  });
  return kinds.every((kind) => kind === kinds[0]) ? kinds[0] ?? "files" : "files";
}

export const fileStart: Record<FileKind, { tool: ToolId; prompt: string }> = {
  images: { tool: "imageConvert", prompt: "Convert photos to WebP" },
  pdfs: { tool: "pdfText", prompt: "Extract text from this PDF" },
  video: { tool: "videoConvert", prompt: "Convert this video to GIF" },
  audio: { tool: "audioConvert", prompt: "Convert this audio to MP3" },
  files: { tool: "zipFiles", prompt: "Create a ZIP from these files" },
};

export function fileLabel(kind: FileKind, files: File[]) {
  if (files.length === 0) return "[drop files]";
  if (files.length === 1) return "[" + files[0].name + "]";
  return "[" + files.length + " " + (kind === "images" ? "photos" : kind === "video" ? "videos" : kind === "audio" ? "audio files" : kindLabels[kind]) + "]";
}

const past: Record<string, string> = {
  add: "Added", blur: "Blurred", compress: "Compressed", convert: "Converted", count: "Counted",
  create: "Created", crop: "Cropped", extract: "Extracted", find: "Found", flip: "Flipped", format: "Formatted",
  generate: "Generated", invert: "Inverted", make: "Made", merge: "Merged", pixelate: "Pixelated", read: "Read",
  remove: "Removed", replace: "Replaced", resize: "Resized", rotate: "Rotated", sort: "Sorted", split: "Split",
  trim: "Trimmed", zip: "Zipped",
};

export function completedSentence(prompt: string, plan: Plan, files: File[]) {
  let clauses: string[] = [];
  try { clauses = splitPrompt(prompt); } catch { /* Use tool titles when the model inferred the steps. */ }
  return plan.steps.map(({ tool }, index) => {
    const clause = (clauses.length === plan.steps.length ? clauses[index] : starterSentence(tool)).replace(/^(?:please\s+|then\s+)+/i, "");
    const first = /^\w+/.exec(clause)?.[0];
    const pastVerb = first && past[first.toLowerCase()];
    let result = pastVerb ? pastVerb + clause.slice(first.length) : "Ran " + toolDetails(tool).title;
    const input = toolDetails(tool).input;
    if (index === 0 && files.length && isFileKind(input)) {
      const noun = input === "images" ? files.length === 1 ? "photo" : "photos"
        : input === "pdfs" ? files.length === 1 ? "PDF" : "PDFs"
          : files.length === 1 ? "file" : "files";
      result = result.replace(fileWords[input], files.length + " " + noun);
    }
    return index ? result[0].toLowerCase() + result.slice(1) : result;
  }).join(", ").replace(/[.!?]+$/, "") + ".";
}
