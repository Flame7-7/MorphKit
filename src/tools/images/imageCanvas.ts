import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageCanvas",
  category: "Images",
  title: "Resize image canvas",
  description: "Fit or crop an image into a new width and height.",
  aliases: ["Fit photo into custom dimensions","Custom image width and height"],
  keywords: ["resize","image","canvas"],
  input: "images",
  output: "images",
  fields: {"width":{"type":"number","label":"Width","min":1,"max":8192,"default":1200},"height":{"type":"number","label":"Height","min":1,"max":8192,"default":630},"fit":{"type":"select","label":"Fit","values":["cover","contain"],"default":"contain"}},
  examples: [{"prompt":"Resize image canvas"},{"prompt":"Fit photo into custom dimensions"},{"prompt":"Custom image width and height"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
