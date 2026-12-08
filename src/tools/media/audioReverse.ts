import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "audioReverse",
  category: "Media",
  title: "Reverse audio",
  description: "Reverse the first 60 seconds of audio.",
  aliases: ["Play audio backwards","Reverse an audio recording"],
  keywords: ["reverse","audio"],
  input: "audio",
  output: "audio",
  fields: {},
  examples: [{"prompt":"Reverse audio"},{"prompt":"Play audio backwards"},{"prompt":"Reverse an audio recording"}],
  execution: "page",
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-media")).run(step, data);
