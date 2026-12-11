import type { Options } from "../types";

const quotedText = /"((?:\\.|[^"\\])*)"|‘([^’]*)’|“([^”]*)”|(?<![\p{L}\p{N}])'((?:\\.|[^'\\])*)'/gu;

const brightnessWord = /\b(?:brighten|lighten|darken|brighter|lighter|darker|brightness)\b/i;
const contrastWord = /\bcontrast\b/i;

function adjustment(clause: string, word: RegExp) {
  const entry = word.exec(clause);
  if (!entry) return;
  const percent = /([+-]?\d+)\s*(?:%|percent\b)/i;
  const tail = clause.slice(entry.index + entry[0].length);
  const head = clause.slice(0, entry.index);
  const amount = percent.exec(tail) ??
    (!brightnessWord.test(head) && !contrastWord.test(head) ? percent.exec(head) : null);
  const sign = /\b(?:darken|darker|lower|reduce|decrease|less)\b/i.test(clause) ? -1 : 1;
  return Math.min(100, Math.abs(Number(amount?.[1] ?? 25))) *
    (amount?.[1].startsWith("-") ? -1 : amount?.[1].startsWith("+") ? 1 : sign);
}

export const parseOptions = {
  imageResize(clause: string): Options {
    const options: Options = {};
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
    return options;
  },
  imageConvert(clause: string): Options {
    const options: Options = {};
    const match = /\b(?:to|as)\s+(?:a\s+)?(png|jpe?g|webp|avif)\b/i.exec(clause) ?? /\b(png|jpe?g|webp|avif)\s*$/i.exec(clause);
    if (match) options.format = match[1].toLowerCase().replace("jpg", "jpeg");
    const quality = /\b(\d{1,3})\s*%\s*quality\b|\bquality\s*(?:of\s*|=\s*)?(\d{1,3})\b/i.exec(clause);
    if (quality) options.quality = Number(quality[1] ?? quality[2]);
    return options;
  },
  imageCompress(clause: string): Options {
    const options: Options = {};
    const quality = /\b(\d+)\s*(?:%|percent\b)|\bquality\s*(?:of\s*|=\s*)?(\d+)/i.exec(clause);
    if (quality) options.quality = Number(quality[1] ?? quality[2]);
    const target = /\b(\d+)\s*k(?:i)?b\b/i.exec(clause);
    if (target) options.targetKB = Number(target[1]);
    return options;
  },
  imageCrop(clause: string): Options {
    const options: Options = {};
    const aspect = /\b(\d{1,3})\s*[:/]\s*(\d{1,3})\b/.exec(clause);
    if (aspect) options.aspect = aspect[1] + ":" + aspect[2];
    return options;
  },
  imageAdjust(clause: string): Options {
    const options: Options = {};
    const brightness = adjustment(clause, brightnessWord);
    const contrast = adjustment(clause, contrastWord);
    if (brightness !== undefined) options.brightness = brightness;
    if (contrast !== undefined) options.contrast = contrast;
    return options;
  },
  imagePixelate(clause: string): Options {
    const options: Options = {};
    const size = /\b(\d+)\s*(?:px|pixels?)\b/i.exec(clause);
    if (size) options.size = Number(size[1]);
    return options;
  },
  imageRound(clause: string): Options {
    const options: Options = {};
    const radius = /\b(\d+)\s*(?:%|percent\b)/i.exec(clause);
    if (/\b(?:circle|circular)\b/i.test(clause)) options.radius = 50;
    else if (radius) options.radius = Number(radius[1]);
    return options;
  },
  imageWatermark(clause: string): Options {
    const options: Options = {};
    const quoted = Array.from(clause.matchAll(quotedText))[0]?.slice(1).find((value) => value !== undefined);
    const written = /\b(?:watermark|stamp)\s+(?:with|saying)\s+(.+?)(?=\s+(?:at\s+)?\d+\s*%\s*opacity\b|$)/i.exec(clause);
    const opacity = /\b(\d+)\s*(?:%|percent\b)\s*opacity\b/i.exec(clause.replace(quotedText, " "));
    if (quoted !== undefined) options.text = quoted.replace(/\\(["'\\])/g, "$1");
    else if (written) options.text = written[1].trim();
    if (opacity) options.opacity = Number(opacity[1]);
    return options;
  },
  textExtract(clause: string): Options {
    const options: Options = {};
    if (/\b(?:links?|urls?)\b/i.test(clause)) options.kind = "links";
    else if (/\bnumbers?\b/i.test(clause)) options.kind = "numbers";
    return options;
  },
  textJoin(clause: string): Options {
    const options: Options = {};
    if (/\bspaces?\b/i.test(clause)) options.separator = "space";
    else if (/\bpipes?\b/i.test(clause)) options.separator = "pipe";
    else if (/\bdashes?\b|\bdash\b/i.test(clause)) options.separator = "dash";
    return options;
  },
  videoConvert(clause: string): Options {
    const options: Options = {};
    const format = /\b(?:to|as|into)\s+(?:an?\s+)?(mp4|webm|gif|mp3|wav)\b/i.exec(clause) ??
      /\b(gif|mp3|wav|mp4|webm)\b\s*$/i.exec(clause);
    if (format) options.format = format[1].toLowerCase();
    return options;
  },
  videoAudio(clause: string): Options {
    const options: Options = {};
    const format = /\b(?:to|as|into)\s+(?:an?\s+)?(mp4|webm|gif|mp3|wav)\b/i.exec(clause) ??
      /\b(gif|mp3|wav|mp4|webm)\b\s*$/i.exec(clause);
    if (format) options.format = format[1].toLowerCase();
    return options;
  },
  videoTrim(clause: string): Options {
    const options: Options = {};
    const interval = /\b(\d+)\s*(?:s(?:ec(?:onds?)?)?)?\s*(?:to|[-–])\s*(\d+)/i.exec(clause);
    if (interval) {
      options.start = Number(interval[1]);
      options.end = Number(interval[2]);
    }
    return options;
  },
  videoCompress(clause: string): Options {
    const options: Options = {};
    const height = /\b(\d+)p\b/i.exec(clause);
    if (height) options.height = Number(height[1]);
    return options;
  },
  pdfRotate(clause: string): Options {
    const options: Options = {};
    const degrees = /(-?\d+)\s*(?:°|degrees?\b)|\b(?:rotate|turn)(?:\s+\D+)?\s+(-?\d+)\b/i.exec(clause);
    if (degrees) {
      const angle = Number(degrees[1] ?? degrees[2]);
      options.rotation = String(/counter[- ]?clockwise|anticlockwise/i.test(clause) || angle < 0 ? 360 - Math.abs(angle) : angle);
    } else if (/\b(?:counter[- ]?clockwise|anticlockwise|left)\b/i.test(clause)) {
      options.rotation = "270";
    }
    return options;
  },
  imageRotate(clause: string): Options {
    const options: Options = {};
    const degrees = /(-?\d+)\s*(?:°|degrees?\b)|\b(?:rotate|turn)(?:\s+\D+)?\s+(-?\d+)\b/i.exec(clause);
    if (degrees) {
      const angle = Number(degrees[1] ?? degrees[2]);
      options.rotation = String(/counter[- ]?clockwise|anticlockwise/i.test(clause) || angle < 0 ? 360 - Math.abs(angle) : angle);
    } else if (/\b(?:counter[- ]?clockwise|anticlockwise|left)\b/i.test(clause)) {
      options.rotation = "270";
    }
    return options;
  },
  pdfExtract(clause: string): Options {
    const options: Options = {};
    const pages = /\bpages?\s+([\d\s,–-]+)/i.exec(clause);
    if (pages) options.pages = pages[1].trim();
    else throw new Error("Specify the PDF pages to extract, for example “Extract pages 1–3, 5.”");
    return options;
  },
  jsonFormat(clause: string): Options {
    const options: Options = {};
    const indent = /\b(\d+)\s+spaces?\b/i.exec(clause);
    if (indent) options.indent = Number(indent[1]);
    return options;
  },
  imageFlip(clause: string): Options {
    const options: Options = {};
    if (/\b(?:vertical(?:ly)?|upside[ -]down|top[ -]to[ -]bottom)\b/i.test(clause)) options.direction = "vertical";
    return options;
  },
};
