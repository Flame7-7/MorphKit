import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageThumbnail",
  category: "Images",
  title: "Create image thumbnail",
  description: "Scale an image down within a selected maximum side.",
  aliases: ["Make a small thumbnail","Fit image within a maximum size"],
  keywords: ["create","image","thumbnail"],
  input: "images",
  output: "images",
  fields: {"edge":{"type":"number","label":"Maximum edge (px)","min":32,"max":2048,"default":320}},
  examples: [{"prompt":"Create image thumbnail"},{"prompt":"Make a small thumbnail"},{"prompt":"Fit image within a maximum size"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
