import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageSprite",
  category: "Images",
  title: "Create sprite sheet",
  description: "Pack images into evenly sized transparent cells.",
  aliases: ["Make a sprite grid","Combine sprite assets"],
  keywords: ["create","sprite","sheet"],
  input: "images",
  output: "images",
  fields: {"columns":{"type":"number","label":"Columns","min":1,"max":12,"default":4},"tile":{"type":"number","label":"Tile size (px)","min":16,"max":600,"default":128}},
  examples: [{"prompt":"Create sprite sheet"},{"prompt":"Make a sprite grid"},{"prompt":"Combine sprite assets"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-compositions")).run(step, data);
