import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "audioSilence",
  category: "Media",
  title: "Trim audio silence",
  description: "Remove leading and trailing silence using a threshold.",
  aliases: ["Remove silence at audio ends","Cut silent margins on an audio file"],
  keywords: ["trim","audio","silence"],
  input: "audio",
  output: "audio",
  fields: {"threshold":{"type":"number","label":"Threshold (dB)","min":-75,"max":-15,"default":-42}},
  examples: [{"prompt":"Trim audio silence"},{"prompt":"Remove silence at audio ends"},{"prompt":"Cut silent margins on an audio file"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
