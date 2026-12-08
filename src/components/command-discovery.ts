import { toolDetails, toolIds } from "@/lib/tools";

const words = (value: string) => value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const catalogue = toolIds.map((tool) => {
  const item = toolDetails(tool);
  return { tool, key: tool, label: item.title, title: words(item.title), aliases: words(item.aliases.join(" ")),
    details: words(item.description) };
});

function match(query: string, candidate: string) {
  if (candidate === query) return 12;
  if (candidate.startsWith(query)) return 9;
  if (query.length > 2 && candidate.includes(query)) return 6;
  if (query.length < 3) return 0;
  let found = 0;
  for (const letter of candidate) if (letter === query[found]) found++;
  return found === query.length && candidate.length - query.length <= 5 ? 4 : 0;
}

export function commandSuggestions(query: string) {
  const tokens = words(query).filter((word) => word.length > 1);
  if (!tokens.length) return [];
  return catalogue.map((tool) => {
    const scores = tokens.map((token) => Math.max(0,
      ...tool.title.map((word) => match(token, word) * 1.2),
      ...tool.aliases.map((word) => match(token, word)),
      ...tool.details.map((word) => match(token, word) / 2),
    ));
    const hits = scores.filter(Boolean).length;
    const score = hits >= Math.ceil(tokens.length * .6) ? scores.reduce((sum, value) => sum + value, 0) : 0;
    return { ...tool, score };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score).slice(0, 6);
}
