import type { Options } from "../types";

export function audioFormat(clause: string): Options {
  const selected = /\b(?:to|as|into)\s+(mp3|wav)\b/i.exec(clause);
  return selected ? { format: selected[1].toLowerCase() } : {};
}

export function cropPercent(clause: string): Options {
  const percent = /\b(\d{1,3})\s*(?:%|percent\b)/i.exec(clause);
  return percent ? { percent: Number(percent[1]) } : {};
}

export function speedPercent(clause: string): Options {
  const value = /\b(\d+(?:\.\d+)?)\s*(%|percent\b|[x×])/i.exec(clause);
  if (!value) return {};
  const multiplier = value[2] === "x" || value[2] === "×" ? 100 : 1;
  return { speed: Math.round(Number(value[1]) * multiplier) };
}

export function preset(clause: string): Options {
  if (/\bstory\b/i.test(clause)) return { preset: "Instagram story" };
  if (/\byoutube\b/i.test(clause)) return { preset: "YouTube thumbnail" };
  if (/\bopen graph\b|\bog\b|1200\s*[x×]\s*630/i.test(clause)) return { preset: "Open Graph" };
  if (/\ba4\b/i.test(clause)) return { preset: "A4 portrait" };
  if (/\bfavicon\b/i.test(clause)) return { preset: "Favicon" };
  return {};
}

export function selectedPages(clause: string): Options {
  const pages = /\bpages?\s+([\d\s,–-]+)/i.exec(clause);
  return pages ? { pages: pages[1].trim() } : {};
}

export function numberStart(clause: string): Options {
  const number = /\b(?:start(?:ing)?|begin(?:ning)?)\s+(?:at|from)\s+(\d+)/i.exec(clause);
  return number ? { start: Number(number[1]) } : {};
}

export function splitSize(clause: string): Options {
  const size = /\bevery\s+(\d+)\s+pages?\b/i.exec(clause);
  return size ? { every: Number(size[1]) } : {};
}
