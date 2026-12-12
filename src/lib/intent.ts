import { MAX_PROMPT, MAX_STEPS, parsePlan, type Plan, type Step } from "./workflow";
import { accepts, toolDetails, toolIds, type Kind, type ToolId } from "./tools";
import { conversionDirection } from "./conversion-direction";

export const examples = [
  { label: "Images to ZIP", prompt: "Resize images to 1080p, convert to WebP, compress to 75%, then download as a ZIP." },
  { label: "Merge PDFs", prompt: "Merge PDFs and rotate them 90 degrees." },
  { label: "Format JSON", prompt: "Format JSON with 2 spaces." },
] as const;

const quotedText = /"((?:\\.|[^"\\])*)"|‘([^’]*)’|“([^”]*)”|(?<![\p{L}\p{N}])'((?:\\.|[^'\\])*)'/gu;
const clauseBreak = /[;\n]+|,\s*(?:and then|then|after that|finally)\b\s*,?\s*|\b(?:and then|then|after that|finally|and)\b\s*,?|,/gi;
const subordinate = /^(?:get (?:it|them|this) (?:below|under|down|to)|(?:make|keep|leave) (?:it|them) (?:below|under|at|in|on)|up to|at least|no more|without|unless)\b/i;
const formatCommand = /^(?:pdfs?|jpe?gs?|pngs?|webp|avif|gif|mp4|webm|csv|json|ya?ml|html|markdown|xml|tsv|mp3|wav)\s+(?:to|into|from)\s+\w/i;
const verbCommand = /^(?:get rid of|pull text|turn .+? (?:into|to)|how many|what is|put .+? (?:in|into)|make .+? (?:smaller|larger|into)|[\p{L}\p{N}_.-]+\.(?:pdf|png|jpe?g|webp|csv|mp4)\s+(?:to|into|compress|resize))\b/iu;

function startsCommand(fragment: string) {
  const text = fragment.trim().replace(/^(?:please\s+|could you\s+|can you\s+)+/i, "");
  if (!text || subordinate.test(text)) return false;
  if (formatCommand.test(text) || verbCommand.test(text)) return true;
  const word = /^\p{L}+/u.exec(text)?.[0].toLowerCase();
  return Boolean(word && commandStarts.has(word) && !/^(?:pdfs?|photos?|images?|videos?|documents?|text|files?|pages?|jpe?gs?|pngs?|webp)$/i.test(word));
}

export function splitPrompt(prompt: string): string[] {
  if (prompt.length > MAX_PROMPT) throw new Error("Keep requests under " + MAX_PROMPT + " characters.");
  if (/(?:\b(?:and|then)|[;,])\s*$/i.test(prompt)) throw new Error("Finish the last step in the command.");
  if (knownNames.has(tokenize(prompt).join(" "))) return [prompt.trim()];
  const searchable = prompt.replace(quotedText, (value) => "x".repeat(value.length))
    .replace(/\b\d{1,3}(?:,\d{3})+\b|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s*\d{4}\b/gi,
      (value) => value.replaceAll(",", "_"))
    .replace(/\b(black|brightness|speed|find)(\s+)and(\s+)(?=white\b|contrast\b|distance\b|replace\b)/gi, "$1$2___$3")
    .replace(/\b(pngs?|jpe?gs?|webp|photos?|images?)(\s+)and(\s+)(?=(?:pngs?|jpe?gs?|webp|photos?|images?)\b)/gi, "$1$2___$3");
  const slices: string[] = [];
  let start = 0;
  for (const match of searchable.matchAll(clauseBreak)) {
    const following = searchable.slice(match.index + match[0].length).trim();
    if (!/^[;\n]/.test(match[0]) && !startsCommand(following)) {
      if (/\b(?:then|after that|finally)\b/i.test(match[0]) && /^\p{L}/u.test(following) && !subordinate.test(following)) {
        throw new Error("Couldn’t match the step after the sequencing phrase.");
      }
      continue;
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

// Phrase cues for commands whose vocabulary differs from the tool title.
const intentCues: readonly [ToolId, RegExp][] = [
  ["imageConvert", /\b(?:screenshot|screen shot)\b.*\b(?:to|into|as)\b.*\b(?:webp|jpe?g|png)\b/i],
  ["imageBackground", /\b(?:get rid of|erase|delete)\s+(?:the\s+)?background\b/i],
  ["imagesToPdf", /\b(?:put|bundle|combine|pack)\b.*\b(?:photos?|pictures?|images?)\b.*\b(?:in|into|as)\b.*\bpdf\b/i],
  ["pdfText", /\b(?:pull|get|extract|copy)\b.*\btext\b.*\bscanned\s+(?:doc(?:ument)?|pdf)\b/i],
  ["textCount", /\bhow many\s+(?:words?|characters?|lines?)\b/i],
  ["calcPercentageOf", /\d\s*(?:%|percent)\s+of\s+[-+]?\d/i],
  ["unitLength", /\b\d+(?:\.\d+)?\s*(?:millimet(?:er|re)s?|centimet(?:er|re)s?|kilomet(?:er|re)s?|met(?:er|re)s?|miles?|inches?|yards?|feet|mm|cm|km|mi|ft|yd|in|m)\s+(?:to|in)\s+(?:millimet(?:er|re)s?|centimet(?:er|re)s?|kilomet(?:er|re)s?|met(?:er|re)s?|miles?|inches?|yards?|feet|mm|cm|km|mi|ft|yd|in|m)\b/i],
  ["generateUuid", /\b(?:generate|give|make|create)\b.*\buuid\b/i],
  ["videoConvert", /\b(?:make|create)\b.*\bgif\b.*\b(?:from|out of)\b.*\b(?:video|clip|movie)\b/i],
  ["calcAttendanceTarget", /\b(?:classes|lectures)\b.*\b(?:skip|miss)\b.*\battendance\b/i],
  ["aiTranslate", /\btranslate\b.*\b(?:to|into)\s+(?:english|spanish|french|german|hindi|chinese|japanese)\b/i],
  ["aiSummarize", /\bsummari[sz]e\b.*\b(?:article|document|passage|post|essay|text)\b/i],
];

const distinctWords = new Map<string, number>();
for (const { names, keywords } of searchIndex) {
  for (const word of new Set([...names.flat(), ...keywords])) {
    distinctWords.set(word, 1 + (distinctWords.get(word) ?? 0));
  }
}

const commonActions:Record<string,string>={
  resize:"resize",compress:"compress",convert:"convert",rotate:"rotate",merge:"merge",extract:"extract",
  remove:"remove",background:"background",format:"format",generate:"generate",summarize:"summarize",translate:"translate"
};
function normalizeRequest(input:string) {
  return input.toLowerCase()
    .replace(/\b(?:isko|ise|ye|mera|mere|meri|ka|ki|ko|karo|kar do|kardo|please|zara)\b/g," ")
    .replace(/\b(?:hata do|hatao|hata|nikal do)\b/g,"remove")
    .replace(/\b(?:jodo|jod do|milao|mila do)\b/g,"merge")
    .replace(/\b(?:chh?ota|chh?oti|kam size|size kam)\b/g,"smaller")
    .replace(/\b(?:banao|bana do)\b/g,"create")
    .replace(/\b(?:bg|backgrnd)\b/g,"background")
    .replace(/\b(?:pic|pics|fot[o]|snapshot)\b/g,"photo")
    .replace(/\b(?:clip|movie|vid)\b/g,"video")
    .replace(/\b[a-z]{5,12}\b/g,word=>{
      if(distinctWords.has(word))return word;
      const near=Object.keys(commonActions).filter(action=>{
        if(Math.abs(action.length-word.length)>1||action[0]!==word[0])return false;
        let i=0;
        while(i<word.length&&word[i]===action[i])i++;
        return word.slice(i+1)===action.slice(i)||word.slice(i)===action.slice(i+1)||
          word.slice(i+1)===action.slice(i+1)||word[i]===action[i+1]&&word[i+1]===action[i]&&word.slice(i+2)===action.slice(i+2);
      });
      return near.length===1?near[0]:word;
    }).replace(/\s+/g," ").trim();
}

export function rankClause(clause: string, context = clause, preferred?: Kind): Candidate[] {
  const literal = clause.replace(quotedText, " ").trim();
  const normalizedRequest = normalizeRequest(literal);
  const terms = tokenize(normalizedRequest);
  if (!terms.length || /\b(?:don['’]t|do not|never|instead of)\b/i.test(literal)) return [];
  const conversion = conversionDirection(literal);
  const contextKind=preferred ?? mentionedKind(normalizedRequest);
  const languageCue: ToolId | undefined =
    /\bbackground\b/.test(normalizedRequest)&&/\bremove\b/.test(normalizedRequest)?"imageBackground":
    /\bmerge\b/.test(normalizedRequest)&&contextKind==="pdfs"?"pdfMerge":
    /\b(?:smaller|compress|shrink)\b/.test(normalizedRequest)&&!/\b(?:resize|scale)\b/.test(normalizedRequest)?
      contextKind==="pdfs"?"pdfCompress":contextKind==="video"?"videoCompress":contextKind==="images"||/chh?ot[ai]/i.test(literal)?"imageCompress":undefined:
    undefined;
  const cue = conversion ?? languageCue ?? intentCues.find(([, pattern]) => pattern.test(literal))?.[0] ??
    (/\b(?:make\b.*\bsmaller|shrink|chhota karo)\b/i.test(literal) ?
      preferred === "pdfs" ? "pdfCompress" : preferred === "video" ? "videoCompress" :
        preferred === "images" || /chhota karo/i.test(literal) ? "imageCompress" : undefined : undefined);
  if (!cue && /^(?:how|why|what|when|where|who)\b/i.test(literal) && !knownNames.has(terms.join(" ")) &&
    !/\b(?:count|percentage|percent|many|much)\b/i.test(literal)) return [];
  const normalized = " " + terms.join(" ") + " ";
  const detected = mentionedKind(literal);
  const explicit = detected === "text" && (preferred === "pdfs" || preferred === "images") ? undefined : detected;
  const attached = preferred === "images" || preferred === "pdfs" || preferred === "video" ||
    preferred === "audio" || preferred === "files" ? preferred : undefined;
  const available = attached ?? explicit ?? preferred ?? mentionedKind(context);
  const query = new Set(terms);
  const results: Candidate[] = [];
  for (const { id, tool, names, keywords } of searchIndex) {
    if (attached && !accepts(tool.input, attached)) continue;
    if (tool.exclude?.test(literal)) continue;
    const compatible = available && accepts(tool.input, available);
    let best = cue === id ? conversion ? 150 : 85 : 0;
    for (const name of names) {
      if (!name.length) continue;
      const phrase = " " + name.join(" ") + " ";
      const overlap = name.filter((word) => query.has(word)).length;
      const coverage = overlap / name.length;
      const rarity = name.filter((word) => query.has(word))
        .reduce((sum, word) => sum + Math.log1p(searchIndex.length / (distinctWords.get(word) ?? 1)), 0);
      const lexical = overlap >= 2 ? Math.min(39, 11 + coverage * 15 + rarity * 1.15) :
        overlap === 1 ? Math.min(21, rarity * 3.5 + 3 * coverage) : 0;
      best = Math.max(best, normalized === phrase ? 100 : normalized.includes(phrase) ? 45 + Math.min(name.length * 3, 15) : lexical);
    }
    if (!tool.context || tool.context.test(literal) || (!explicit && (compatible || tool.context.test(context)))) {
      for (const pattern of tool.patterns ?? []) {
        const match = pattern.exec(literal) ?? pattern.exec(normalizedRequest);
        if (match) best = Math.max(best, 35 + Math.min(tokenize(match[0]).length * 4, 22));
      }
    }
    if (!best && terms.length) {
      const hits=terms.filter(word=>keywords.has(word));
      if(hits.length)best=Math.min(27,7+hits.length*6+hits.length/terms.length*5);
    }
    if (!best) continue;
    const keywordScore = Math.min(5, terms.filter((word) => keywords.has(word)).length);
    const quotedValue = clause !== literal && [...clause.matchAll(quotedText)].length > 0 &&
      Object.values(tool.fields).some((field) => field.type === "text");
    const support = compatible ? (tool.input === available ? 9 : 3) : explicit ? -4 : 0;
    results.push({ id, score: best + keywordScore + support + (quotedValue ? 5 : 0) });
  }
  return results.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, 3);
}

export class UncertainCommand extends Error {
  constructor(clause: string, readonly candidates: Candidate[]) {
    super("I couldn’t match “" + clause + "” to a tool. Try an example or open the tool library.");
  }
}

export function stepFromClause(tool: ToolId, clause: string): Step {
  if (tool === "videoConvert" && /\bgif\b.*\b(?:from|out of)\b/i.test(clause)) return { tool, options: { format: "gif" } };
  if (tool === "aiTranslate") {
    const field = toolDetails(tool).fields.language;
    const language = /\b(?:to|into)\s+(\w+)\b/i.exec(clause)?.[1].toLowerCase();
    const value = field.type === "select" && field.values.find((option) => option.toLowerCase() === language);
    if (value) return { tool, options: { language: value } };
  }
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
