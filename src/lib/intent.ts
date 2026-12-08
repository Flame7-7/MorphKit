import { MAX_PROMPT, MAX_STEPS, parsePlan, type Plan, type Step } from "./workflow";
import { accepts, toolDetails, toolIds, type Kind, type ToolId } from "./tools";

export const examples = [
  { label: "Images to ZIP", prompt: "Resize images to 1080p, convert to WebP, compress to 75%, then download as a ZIP." },
  { label: "Merge PDFs", prompt: "Merge PDFs and rotate them 90 degrees." },
  { label: "Format JSON", prompt: "Format JSON with 2 spaces." },
] as const;

const quotedText = /"((?:\\.|[^"\\])*)"|‘([^’]*)’|“([^”]*)”|(?<![\p{L}\p{N}])'((?:\\.|[^'\\])*)'/gu;
const clauseBreak = /[;\n]+|,\s*(?:and\s+)?then\s+|\b(?:and then|then|and)\b|,/gi;

export function splitPrompt(prompt: string): string[] {
  if (prompt.length > MAX_PROMPT) throw new Error("Keep requests under " + MAX_PROMPT + " characters.");
  if (/(?:\b(?:and|then)|[;,])\s*$/i.test(prompt)) throw new Error("Finish the last step in the command.");
  if (knownNames.has(tokenize(prompt).join(" "))) return [prompt.trim()];
  const searchable = prompt.replace(quotedText, (value) => "x".repeat(value.length))
    .replace(/\b(black|brightness|speed|find)(\s+)and(\s+)(?=white\b|contrast\b|distance\b|replace\b)/gi, "$1$2___$3")
    .replace(/\b(pngs?|jpe?gs?|webp|photos?|images?)(\s+)and(\s+)(?=(?:pngs?|jpe?gs?|webp|photos?|images?)\b)/gi, "$1$2___$3");
  const slices: string[] = [];
  let start = 0;
  for (const match of searchable.matchAll(clauseBreak)) {
    if (match[0] === ",") {
      const next = /^\s*(\p{L}+)/u.exec(searchable.slice(match.index + 1))?.[1].toLowerCase();
      if (!next || !commandStarts.has(next)) continue;
    }
    slices.push(prompt.slice(start, match.index));
    start = match.index + match[0].length;
  }
  slices.push(prompt.slice(start));
  const clauses = slices
    .map((clause) => clause.trim().replace(/^[,;\s]+|[,;.!\s]+$/g, ""))
    .filter(Boolean);
  if (!clauses.length) throw new Error("Describe a task to build a workflow.");
  if (clauses.length > MAX_STEPS) throw new Error("A workflow can have up to six steps.");
  return clauses;
}

const stopWords = new Set("a an all as at and by do for give i in is it make me my of on please the these this those to with want".split(" "));
const toSingular = (word: string) => word.length > 3 && /[^sui]s$/.test(word) ? word.slice(0, -1) : word;

export function tokenize(text: string) {
  return (text.toLowerCase().replace(/\b([az])\s*[-–]\s*([az])\b/g, "$1$2").match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((word) => !stopWords.has(word)).map(toSingular);
}

function mentionedKind(text: string): Kind | undefined {
  if (/\bpdfs?\b/i.test(text)) return "pdfs";
  if (/\b(?:videos?|mp4|webm|mov|mkv|avi|m4v|gif)\b/i.test(text)) return "video";
  if (/\b(?:images?|photos?|pictures?|pngs?|jpe?gs?|webp|avif|ico)\b/i.test(text)) return "images";
  if (/\b(?:audio|mp3|wav|flac)\b/i.test(text)) return "audio";
  if (/\b(?:text|words?|lines?|csv|json)\b/i.test(text)) return "text";
}

export type Candidate = { id: ToolId; score: number };

const searchIndex = toolIds.map((id) => {
  const tool = toolDetails(id);
  return { id, tool, names: [tool.title, ...tool.aliases].map((name) => tokenize(name)),
    keywords: new Set(tool.keywords.flatMap(tokenize)) };
});
const knownNames = new Set(searchIndex.flatMap(({ names }) => names.map((name) => name.join(" "))));
const commandStarts = new Set([
  "blur", "download", "lighten", "darken", "ocr", "sepia", "stamp", "watermark", "zip",
  ...searchIndex.flatMap(({ tool }) => [tool.title, ...tool.aliases]
    .map((title) => title.match(/^\p{L}+/u)?.[0].toLowerCase() ?? "")),
]);

export function rankClause(clause: string, context = clause, preferred?: Kind): Candidate[] {
  const literal = clause.replace(quotedText, " ").trim();
  const terms = tokenize(literal);
  if (!terms.length || /\b(?:don['’]t|do not|never|instead of)\b/i.test(literal)) return [];
  if (/^(?:how|why|what|when|where|who)\b/i.test(literal) && !knownNames.has(terms.join(" ")) &&
    !/\b(?:count|percentage|percent|many|much)\b/i.test(literal)) return [];
  const normalized = " " + terms.join(" ") + " ";
  const detected = mentionedKind(literal);
  const explicit = detected === "text" && (preferred === "pdfs" || preferred === "images") ? undefined : detected;
  const available = explicit ?? preferred ?? mentionedKind(context);
  const query = new Set(terms);
  const results: Candidate[] = [];
  for (const { id, tool, names, keywords } of searchIndex) {
    if (tool.exclude?.test(literal)) continue;
    const compatible = available && accepts(tool.input, available);
    let best = 0;
    for (const name of names) {
      if (!name.length) continue;
      const phrase = " " + name.join(" ") + " ";
      const overlap = name.filter((word) => query.has(word)).length;
      const lexical = overlap >= 2 ? 25 * overlap / Math.max(name.length, query.size) : 0;
      best = Math.max(best, normalized === phrase ? 100 : normalized.includes(phrase) ? 45 + Math.min(name.length * 3, 15) : lexical);
    }
    if (!tool.context || tool.context.test(literal) || (!explicit && (compatible || tool.context.test(context)))) {
      for (const pattern of tool.patterns ?? []) {
        const match = pattern.exec(literal);
        if (match) best = Math.max(best, 35 + Math.min(tokenize(match[0]).length * 4, 22));
      }
    }
    if (!best) continue;
    const keywordScore = Math.min(5, terms.filter((word) => keywords.has(word)).length);
    const support = compatible ? (tool.input === available ? 9 : 3) : explicit ? -4 : 0;
    results.push({ id, score: best + keywordScore + support });
  }
  return results.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, 3);
}

export class UncertainCommand extends Error {
  constructor(clause: string, readonly candidates: Candidate[]) {
    super("I couldn’t match “" + clause + "” to a tool. Try an example or open the tool library.");
  }
}

export function stepFromClause(tool: ToolId, clause: string): Step {
  return { tool, options: toolDetails(tool).parseOptions?.(clause) ?? {} };
}

export function classifyLocal(prompt: string, input?: Kind): Plan {
  const steps: Step[] = [];
  for (const clause of splitPrompt(prompt)) {
    const previous = steps.at(-1);
    const ranked = rankClause(clause, prompt, previous ? toolDetails(previous.tool).output : input);
    if (!ranked[0] || ranked[0].score < 33) throw new UncertainCommand(clause, ranked);
    steps.push(stepFromClause(ranked[0].id, clause));
  }
  return parsePlan({ steps });
}
