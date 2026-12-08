import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageCollage",
  category: "Images",
  title: "Create photo collage",
  description: "Make a grid with cropped image tiles and gutters.",
  aliases: ["Arrange images in a grid","Make a photo grid collage"],
  keywords: ["create","photo","collage"],
  input: "images",
  output: "images",
  fields: {"columns":{"type":"number","label":"Columns","min":1,"max":12,"default":3},"tile":{"type":"number","label":"Tile size (px)","min":32,"max":800,"default":256}},
  examples: [{"prompt":"Create photo collage"},{"prompt":"Arrange images in a grid"},{"prompt":"Make a photo grid collage"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-compositions")).run(step, data);
