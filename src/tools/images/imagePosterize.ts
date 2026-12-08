import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imagePosterize",
  category: "Images",
  title: "Posterize image",
  description: "Reduce each color channel to discrete levels.",
  aliases: ["Reduce image color levels","Make a posterized photo"],
  keywords: ["posterize","image"],
  input: "images",
  output: "images",
  fields: {"levels":{"type":"number","label":"Levels","min":2,"max":32,"default":5}},
  examples: [{"prompt":"Posterize image"},{"prompt":"Reduce image color levels"},{"prompt":"Make a posterized photo"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
