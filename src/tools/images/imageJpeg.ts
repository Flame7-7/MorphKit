import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageJpeg",
  category: "Images",
  title: "Export JPEG with quality",
  description: "Flatten onto white and set JPEG quality.",
  aliases: ["Make a JPEG with white background","Flatten transparency to JPEG"],
  keywords: ["export","jpeg","with","quality"],
  input: "images",
  output: "images",
  fields: {"quality":{"type":"number","label":"Quality (%)","min":1,"max":100,"default":85}},
  examples: [{"prompt":"Export JPEG with quality"},{"prompt":"Make a JPEG with white background"},{"prompt":"Flatten transparency to JPEG"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
