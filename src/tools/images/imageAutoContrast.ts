import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageAutoContrast",
  category: "Images",
  title: "Auto contrast image",
  description: "Stretch the observed luminance range toward black and white.",
  aliases: ["Stretch photo contrast","Automatically improve contrast"],
  keywords: ["auto","contrast","image"],
  input: "images",
  output: "images",
  fields: {},
  examples: [{"prompt":"Auto contrast image"},{"prompt":"Stretch photo contrast"},{"prompt":"Automatically improve contrast"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
