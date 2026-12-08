import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "audioMerge",
  category: "Media",
  title: "Join audio clips",
  description: "Resample and join audio clips in the order supplied.",
  aliases: ["Concatenate audio files","Merge several tracks into one"],
  keywords: ["join","audio","clips"],
  input: "audio",
  output: "audio",
  fields: {},
  examples: [{"prompt":"Join audio clips"},{"prompt":"Concatenate audio files"},{"prompt":"Merge several tracks into one"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
