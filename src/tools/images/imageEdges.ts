import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageEdges",
  category: "Images",
  title: "Detect image edges",
  description: "Show edges detected by a Laplacian kernel.",
  aliases: ["Apply edge detection","Extract image outlines"],
  keywords: ["detect","image","edges"],
  input: "images",
  output: "images",
  fields: {},
  examples: [{"prompt":"Detect image edges"},{"prompt":"Apply edge detection"},{"prompt":"Extract image outlines"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
