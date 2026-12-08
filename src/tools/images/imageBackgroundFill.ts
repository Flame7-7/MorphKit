import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageBackgroundFill",
  category: "Images",
  title: "Fill transparent background",
  description: "Place a chosen solid color behind the image.",
  aliases: ["Fill image transparency","Replace alpha with a solid color"],
  keywords: ["fill","transparent","background"],
  input: "images",
  output: "images",
  fields: {"color":{"type":"text","label":"HEX color","max":7,"default":"#ffffff"}},
  examples: [{"prompt":"Fill transparent background"},{"prompt":"Fill image transparency"},{"prompt":"Replace alpha with a solid color"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-effects")).run(step, data);
