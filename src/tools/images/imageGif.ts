import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageGif",
  category: "Images",
  title: "Make GIF from images",
  description: "Encode the selected images as looping frames in a GIF.",
  aliases: ["Animate photos into GIF","Turn images into animated GIF"],
  keywords: ["make","gif","from","images"],
  input: "images",
  output: "images",
  fields: {"width":{"type":"number","label":"Maximum edge (px)","min":32,"max":640,"default":400},"delay":{"type":"number","label":"Frame duration (ms)","min":40,"max":5000,"default":250}},
  examples: [{"prompt":"Make GIF from images"},{"prompt":"Animate photos into GIF"},{"prompt":"Turn images into animated GIF"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-compositions")).run(step, data);
