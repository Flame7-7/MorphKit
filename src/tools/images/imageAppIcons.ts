import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageAppIcons",
  category: "Images",
  title: "Create app icon set",
  description: "Generate eight PNG icons for different resolutions.",
  aliases: ["Export multiple app icons","Make app icon ZIP"],
  keywords: ["create","app","icon","set"],
  input: "images",
  output: "files",
  fields: {},
  examples: [{"prompt":"Create app icon set"},{"prompt":"Export multiple app icons"},{"prompt":"Make app icon ZIP"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-compositions")).run(step, data);
