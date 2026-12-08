import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageGridSplit",
  category: "Images",
  title: "Split image into a grid",
  description: "Divide one image into individually downloadable tiles.",
  aliases: ["Crop a photo into tiles","Tile a photo into rows and columns"],
  keywords: ["split","image","into","grid"],
  input: "images",
  output: "images",
  fields: {"columns":{"type":"number","label":"Columns","min":1,"max":12,"default":3},"rows":{"type":"number","label":"Rows","min":1,"max":12,"default":3}},
  examples: [{"prompt":"Split image into a grid"},{"prompt":"Crop a photo into tiles"},{"prompt":"Tile a photo into rows and columns"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-compositions")).run(step, data);
