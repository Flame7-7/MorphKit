import { cropPercent } from "../shared/catalog-options";
import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "audioVolume",
  category: "Media",
  title: "Adjust audio volume",
  description: "Scale audio amplitude and export WAV.",
  aliases: ["Change audio gain","Boost audio volume"],
  keywords: ["adjust","audio","volume"],
  input: "audio",
  output: "audio",
  fields: {"percent":{"type":"number","label":"Volume (%)","min":1,"max":300,"default":100}},
  parseOptions: cropPercent,
  patterns: [/\b(?:boost|adjust|change|reduce)\b.*\b(?:volume|audio gain)\b/i],
  examples: [{"prompt":"Adjust audio volume"},{"prompt":"Change audio gain"},{"prompt":"Boost audio volume"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
