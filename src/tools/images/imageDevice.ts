import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageDevice",
  category: "Images",
  title: "Device mockup frame",
  description: "Place an image in a simple rounded device frame.",
  aliases: ["Frame a screenshot as a device","Put screenshot in a device outline"],
  keywords: ["device","mockup","frame"],
  input: "images",
  output: "images",
  fields: {"padding":{"type":"number","label":"Padding (px)","min":1,"max":180,"default":24}},
  examples: [{"prompt":"Device mockup frame"},{"prompt":"Frame a screenshot as a device"},{"prompt":"Put screenshot in a device outline"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
