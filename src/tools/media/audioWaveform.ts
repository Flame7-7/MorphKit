import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "audioWaveform",
  category: "Media",
  title: "Audio waveform image",
  description: "Render a PNG preview of the audio waveform.",
  aliases: ["Draw audio waves as PNG","Visualize an audio waveform"],
  keywords: ["audio","waveform","image"],
  input: "audio",
  output: "images",
  fields: {},
  examples: [{"prompt":"Audio waveform image"},{"prompt":"Draw audio waves as PNG"},{"prompt":"Visualize an audio waveform"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
