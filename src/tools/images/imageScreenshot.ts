import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageScreenshot",
  category: "Images",
  title: "Beautify screenshot",
  description: "Add padding, rounded corners, a shadow, and a gradient background.",
  aliases: ["Make a presentation-ready screenshot","Pad screenshot with a gradient"],
  keywords: ["beautify","screenshot"],
  input: "images",
  output: "images",
  fields: {"padding":{"type":"number","label":"Padding (px)","min":12,"max":180,"default":48}},
  examples: [{"prompt":"Beautify screenshot"},{"prompt":"Make a presentation-ready screenshot"},{"prompt":"Pad screenshot with a gradient"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
