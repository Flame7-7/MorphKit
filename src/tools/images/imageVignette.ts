import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageVignette",
  category: "Images",
  title: "Apply a vignette",
  description: "Darken pixels progressively toward the corners.",
  aliases: ["Darken image edges","Vignette filter"],
  keywords: ["apply","vignette"],
  input: "images",
  output: "images",
  fields: {"amount":{"type":"number","label":"Amount","min":0,"max":100,"default":35}},
  examples: [{"prompt":"Apply a vignette"},{"prompt":"Darken image edges"},{"prompt":"Vignette filter"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
