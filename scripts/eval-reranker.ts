import { AutoModelForSequenceClassification, AutoTokenizer } from "@huggingface/transformers";
import { toolDetails } from "../src/lib/tools";
import type { Candidate } from "../src/lib/intent";

export async function loadReranker() {
  const name = "Xenova/ms-marco-MiniLM-L-6-v2";
  const [tokenize, model] = await Promise.all([
    AutoTokenizer.from_pretrained(name),
    AutoModelForSequenceClassification.from_pretrained(name, { dtype: "q8" }),
  ]);
  return {
    async rank(query: string, candidates: Candidate[]) {
      const head = candidates.slice(0, 8);
      if (head.length < 2) return candidates;
      const documents = head.map(({ id }) => {
        const tool = toolDetails(id);
        return [tool.title, tool.description, ...tool.aliases].join(". ");
      });
      const input = tokenize(head.map(() => query), { text_pair: documents, padding: true, truncation: true, max_length: 128 });
      const output = await model(input);
      const sorted = head.map((candidate, index) => ({ candidate, logit: Number(output.logits.data[index]) }))
        .sort((a, b) => b.logit - a.logit).map(({ candidate }) => candidate);
      return [...sorted, ...candidates.slice(8)];
    },
    dispose: () => model.dispose(),
  };
}
