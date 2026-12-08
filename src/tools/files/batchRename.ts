import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "batchRename",
  category: "Files",
  title: "Batch rename files",
  description: "Rename files using {n}, {name}, and {date} placeholders.",
  aliases: ["Rename files with a template","Number a batch of filenames"],
  keywords: ["batch","rename","files"],
  input: "files",
  output: "files",
  fields: {"pattern":{"type":"text","label":"Name pattern","max":120,"default":"{n}-{name}"}},
  examples: [{"prompt":"Batch rename files"},{"prompt":"Rename files with a template"},{"prompt":"Number a batch of filenames"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-files")).run(step, data);
