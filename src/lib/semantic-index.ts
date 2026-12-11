import { z } from "zod";
import { toolIds } from "./tools";

export const indexMetadata = z.object({
  model: z.string(),
  pooling: z.enum(["mean", "cls"]),
  dimensions: z.number().int().positive(),
  tools: z.array(z.enum(toolIds)).min(1),
});

export function scoreEmbeddings(query: ArrayLike<number>, index: Int8Array, metadata: z.infer<typeof indexMetadata>) {
  const { dimensions, tools } = metadata;
  if (query.length !== dimensions || index.length !== dimensions * tools.length) throw new Error("Invalid search index.");
  const best = new Map<typeof tools[number], number>();
  for (const [row, tool] of tools.entries()) {
    let dot = 0;
    let norm = 0;
    for (let col = 0; col < dimensions; col++) {
      const value = index[row * dimensions + col];
      dot += value * query[col];
      norm += value * value;
    }
    if (norm) best.set(tool, Math.max(best.get(tool) ?? -1, dot / Math.sqrt(norm)));
  }
  return [...best].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score);
}
