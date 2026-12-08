import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageEmboss",
  category: "Images",
  title: "Emboss image",
  description: "Apply a relief kernel to image pixels.",
  aliases: ["Apply an emboss filter","Make embossed photo edges"],
  keywords: ["emboss","image"],
  input: "images",
  output: "images",
  fields: {},
  examples: [{"prompt":"Emboss image"},{"prompt":"Apply an emboss filter"},{"prompt":"Make embossed photo edges"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
