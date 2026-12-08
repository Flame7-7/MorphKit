import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageWebp",
  category: "Images",
  title: "Export WebP with quality",
  description: "Export WebP with a chosen quality and preserve alpha.",
  aliases: ["Make a transparent WebP","Choose WebP image quality"],
  keywords: ["export","webp","with","quality"],
  input: "images",
  output: "images",
  fields: {"quality":{"type":"number","label":"Quality (%)","min":1,"max":100,"default":85}},
  examples: [{"prompt":"Export WebP with quality"},{"prompt":"Make a transparent WebP"},{"prompt":"Choose WebP image quality"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
