import { MAX_PROMPT, MAX_STEPS, parsePlan, type Plan, type Step } from "./workflow";
import type { ToolId } from "./tools";

export const examples = [
  { label: "Images to ZIP", prompt: "Resize images to 1080p, convert to WebP, compress to 75%, then download as a ZIP.", icon: "Image" },
  { label: "Merge PDFs", prompt: "Merge PDFs and rotate them 90 degrees.", icon: "Files" },
  { label: "Format JSON", prompt: "Format JSON with 2 spaces.", icon: "Braces" },
] as const;

export function splitPrompt(prompt: string): string[] {
  if (prompt.length > MAX_PROMPT) throw new Error("Keep requests under " + MAX_PROMPT + " characters.");
  if (/(?:\b(?:and|then)|[;,])\s*$/i.test(prompt)) throw new Error("Finish the last step in the command.");
  const clauses = prompt.trim()
    .replace(/\bblack and white\b/gi, "grayscale")
    .replace(/\b(pngs?|jpe?gs?|webp|photos?|images?)\s+and\s+(?=(?:pngs?|jpe?gs?|webp|photos?|images?)\b)/gi, "$1 / ")
    .split(/\s*(?:[;\n]+|,\s*(?:and\s+)?then\s+|\b(?:and then|then|and)\b|,(?=\s*(?:convert|compress|resize|rotate|merge|extract|zip|format|sort|encode|decode|hash|remove|download|generate|make|crop|blur|trim|ocr)\b))\s*/i)
    .map((clause) => clause.trim().replace(/^[,;\s]+|[,;.!\s]+$/g, ""))
    .filter(Boolean);
  if (!clauses.length) throw new Error("Describe a task to build a workflow.");
  if (clauses.length > MAX_STEPS) throw new Error("A workflow can have up to six steps.");
  return clauses;
}

function findTool(clause: string, context: string, previous?: ToolId): ToolId | undefined {
  const pdf = /\bpdfs?\b/i.test(clause) ||
    (!/\b(?:images?|photos?|pngs?|jpe?gs?|webp)\b/i.test(clause) &&
      (previous ? /^(pdfMerge|pdfExtract|pdfRotate|imagesToPdf)$/.test(previous) : /\bpdfs?\b/i.test(context)));
  const video = /\b(?:videos?|mp4|webm|mov|mkv|avi|m4v|gif)\b/i.test(clause) ||
    /^(videoCompress|videoConvert|videoTrim)$/.test(previous ?? "");
  if (/^(?:how|why|what|when|where|who)\b|\b(?:don['’]t|do not|never|instead of)\b/i.test(clause)) return;
  if (/\b(?:zip|archive)\b/i.test(clause) && !/\b(?:unzip|extract|open|inspect)\b/i.test(clause)) return "zipFiles";
  if (/\b(?:extract|pull|read|recognize|recognise|copy|get|convert)\b.*\b(?:text|words)\b|\bocr\b/i.test(clause) &&
    (pdf || /\b(?:ocr|images?|photos?|scans?|screenshots?)\b/i.test(clause))) return pdf ? "pdfText" : "imageOcr";
  if (/\b(?:remove|erase|cut out|delete)\b.*\bbackground\b|\btransparent background\b/i.test(clause)) return "imageBackground";
  if (/\bblur\b.*\bfaces?\b/i.test(clause)) return "imageBlurFaces";
  if (/\bcrop\b|\bmake\b.*\bsquare\b/i.test(clause)) return "imageCrop";
  if (/\b(?:extract|rip|pull|save)\b.*\baudio\b|\bvideo\b.*\b(?:to|as)\s+(?:mp3|wav)\b/i.test(clause)) return "videoAudio";
  if (video && /\b(?:trim|clip|cut)\b/i.test(clause)) return "videoTrim";
  if (video && /\b(?:compress|shrink|smaller)\b/i.test(clause)) return "videoCompress";
  if (/\b(?:to|as|into)\s+(?:an?\s+)?(?:mp4|webm|gif)\b/i.test(clause) ||
    (video && /\bconvert\b/i.test(clause))) return "videoConvert";
  if (/\bqr(?:\s+code)?\b/i.test(clause) && !/\b(?:scan|read|decode)\b/i.test(clause)) return "qrCode";
  if (/\b(?:into|to)\s+(?:a\s+)?pdf\b/i.test(clause) && !/\b(?:word|docx?|xlsx?|powerpoint|pptx?|html|text|csv|json)\b/i.test(clause)) return "imagesToPdf";
  if (/\b(?:merge|combine|join)\b/i.test(clause) && pdf) return "pdfMerge";
  if (/\b(?:extract|keep|select)\b/i.test(clause) && (pdf || /\bpages?\b/i.test(clause))) return "pdfExtract";
  if (/\b(?:rotate|turn)\b/i.test(clause)) return pdf ? "pdfRotate" : "imageRotate";
  if (/\b(?:resize|scale)\b|\bchange (?:the )?(?:image )?dimensions\b|\bhalf (?:the |its )?size\b|\d+\s*(?:px|pixels?)?\s*wide\b/i.test(clause)) return "imageResize";
  if (/\b(?:compress|shrink|smaller|reduce (?:the )?file size)\b/i.test(clause) && !pdf) return "imageCompress";
  if (/\b(?:gr[ae]yscale|monochrome|desaturate)\b/i.test(clause)) return "imageGrayscale";
  if (/\b(?:to|as)\s+(?:a\s+)?(?:png|jpe?g|webp)\b|^(?:png|jpe?g|webp)$/i.test(clause)) return "imageConvert";
  if (/\b(?:word count|count (?:\w+ ){0,2}words|count (?:\w+ ){0,2}characters)\b/i.test(clause)) return "textCount";
  if (/\b(?:upper\s*case|capital letters|all caps)\b/i.test(clause)) return "textUppercase";
  if (/\b(?:lower\s*case|small letters)\b/i.test(clause)) return "textLowercase";
  if (/\b(?:dedup(?:licate)?|unique lines|duplicate lines)\b/i.test(clause)) return "textUnique";
  if (/\b(?:sort|alphabetiz[es])\b/i.test(clause) && !/\b(?:descending|reverse|json|csv)\b/i.test(clause)) return "textSort";
  if (/\bbase\s*64\b/i.test(clause)) return /\b(?:decode|from)\b/i.test(clause) ? "base64Decode" : "base64Encode";
  if (/\bsha[- ]?256\b|\bhash (?:my |the )?text\b/i.test(clause)) return "sha256";
  if (/\bjson\b/i.test(clause) || (/^json/.test(previous ?? "") && /\b(?:minify|indent|format)\b/i.test(clause))) {
    if (/\b(?:minify|compact)\b/i.test(clause)) return "jsonMinify";
    if (/\b(?:format|pretty[ -]?print|indent|beautify)\b|^json$/i.test(clause)) return "jsonFormat";
  }
}

export function stepFromClause(tool: ToolId, clause: string): Step {
  const options: Step["options"] = {};
  if (tool === "imageResize") {
    if (/\d\s*[x×]\s*\d/i.test(clause)) throw new Error("Give one target width or height so the image keeps its aspect ratio.");
    const height = /(?:\bheight\s+(?:of\s+|to\s+)?(\d+)|\b(\d+)\s*(?:px\s*)?(?:tall|high|p\b))/i.exec(clause);
    const size = /\b(\d+)(?:\s*(?:px|pixels?))?\b/i.exec(clause);
    const percent = /\b(\d+)\s*(?:%|percent\b)/i.exec(clause);
    if (percent || /\bhalf (?:the |its )?size\b/i.test(clause)) {
      options.axis = "percent";
      options.percent = percent ? Number(percent[1]) : 50;
    } else if (height) {
      options.width = Number(height[1] ?? height[2]);
      options.axis = "height";
    } else if (size) {
      options.width = Number(size[1]);
    }
  }
  if (tool === "imageConvert") {
    const match = /\b(?:to|as)\s+(?:a\s+)?(png|jpe?g|webp)\b/i.exec(clause) ?? /\b(png|jpe?g|webp)\s*$/i.exec(clause);
    if (match) options.format = match[1].toLowerCase().replace("jpg", "jpeg");
  }
  if (tool === "imageCompress") {
    const quality = /\b(\d+)\s*(?:%|percent\b)|\bquality\s*(?:of\s*|=\s*)?(\d+)/i.exec(clause);
    if (quality) options.quality = Number(quality[1] ?? quality[2]);
    const target = /\b(\d+)\s*k(?:i)?b\b/i.exec(clause);
    if (target) options.targetKB = Number(target[1]);
  }
  if (tool === "imageCrop") {
    const aspect = /\b(\d{1,3})\s*[:/]\s*(\d{1,3})\b/.exec(clause);
    if (aspect) options.aspect = aspect[1] + ":" + aspect[2];
  }
  if (tool === "videoConvert" || tool === "videoAudio") {
    const format = /\b(?:to|as|into)\s+(?:an?\s+)?(mp4|webm|gif|mp3|wav)\b/i.exec(clause) ??
      /\b(gif|mp3|wav|mp4|webm)\b\s*$/i.exec(clause);
    if (format) options.format = format[1].toLowerCase();
  }
  if (tool === "videoTrim") {
    const interval = /\b(\d+)\s*(?:s(?:ec(?:onds?)?)?)?\s*(?:to|[-–])\s*(\d+)/i.exec(clause);
    if (interval) {
      options.start = Number(interval[1]);
      options.end = Number(interval[2]);
    }
  }
  if (tool === "videoCompress") {
    const height = /\b(\d+)p\b/i.exec(clause);
    if (height) options.height = Number(height[1]);
  }
  if (tool === "pdfRotate" || tool === "imageRotate") {
    const degrees = /(-?\d+)\s*(?:°|degrees?\b)|\b(?:rotate|turn)(?:\s+\D+)?\s+(-?\d+)\b/i.exec(clause);
    if (degrees) {
      const angle = Number(degrees[1] ?? degrees[2]);
      options.rotation = String(/counter[- ]?clockwise|anticlockwise/i.test(clause) || angle < 0 ? 360 - Math.abs(angle) : angle);
    } else if (/\b(?:counter[- ]?clockwise|anticlockwise|left)\b/i.test(clause)) {
      options.rotation = "270";
    }
  }
  if (tool === "pdfExtract") {
    const pages = /\bpages?\s+([\d\s,–-]+)/i.exec(clause);
    if (pages) options.pages = pages[1].trim();
    else throw new Error("Specify the PDF pages to extract, for example “Extract pages 1–3, 5.”");
  }
  if (tool === "jsonFormat") {
    const indent = /\b(\d+)\s+spaces?\b/i.exec(clause);
    if (indent) options.indent = Number(indent[1]);
  }
  return { tool, options };
}

export function classifyLocal(prompt: string): Plan {
  const steps: Step[] = [];
  for (const clause of splitPrompt(prompt)) {
    const tool = findTool(clause, prompt, steps.at(-1)?.tool);
    if (!tool) throw new Error("I couldn’t match “" + clause + "” to a tool. Try an example or open the tool library.");
    steps.push(stepFromClause(tool, clause));
  }
  return parsePlan({ steps });
}
