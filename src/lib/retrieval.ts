import { rankClause, splitPrompt, tokenize } from "./intent";
import { toolDetails, toolIds, type ToolId } from "./tools";

type Document = { id: ToolId; counts: Map<string, number>; length: number };
let index: { documents: Document[]; frequencies: Map<string, number>; average: number } | undefined;

function buildIndex() {
  const frequencies = new Map<string, number>();
  const documents = toolIds.map((id) => {
    const tool = toolDetails(id);
    const terms = tokenize([tool.title, tool.title, tool.title, ...tool.aliases, ...tool.keywords,
      tool.description, ...tool.examples.map((example) => example.prompt)].join(" "));
    const counts = new Map<string, number>();
    for (const word of terms) counts.set(word, (counts.get(word) ?? 0) + 1);
    for (const word of counts.keys()) frequencies.set(word, (frequencies.get(word) ?? 0) + 1);
    return { id, counts, length: terms.length };
  });
  return { documents, frequencies, average: documents.reduce((sum, item) => sum + item.length, 0) / documents.length };
}

export function rankLexical(prompt: string) {
  const { documents, frequencies, average } = index ??= buildIndex();
  const terms = [...new Set(tokenize(prompt))];
  return documents.map(({ id, counts, length }) => {
    const score = terms.reduce((sum, term) => {
      const count = counts.get(term) ?? 0;
      if (!count) return sum;
      const frequency = frequencies.get(term) ?? 0;
      const weight = Math.log(1 + (documents.length - frequency + .5) / (frequency + .5));
      return sum + weight * (count * 2.2) / (count + 1.2 * (.25 + .75 * length / average));
    }, 0);
    return { id, score };
  }).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export function retrieveTools(prompt: string): ToolId[] {
  const ranked = rankLexical(prompt);
  let clauses: string[];
  try { clauses = splitPrompt(prompt); } catch { clauses = [prompt]; }
  const matches = clauses.flatMap((clause) => rankClause(clause, prompt).slice(0, 2).filter(({ score }) => score >= 33).map(({ id }) => id));
  return [...new Set([...matches, ...ranked.map(({ id }) => id)])].slice(0, 12);
}
