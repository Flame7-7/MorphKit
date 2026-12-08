import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "imageFaviconPack",
  category: "Images",
  title: "Create favicon pack",
  description: "Package six PNG icon sizes in a ZIP.",
  aliases: ["Generate favicon ZIP","Make website favicon icons"],
  keywords: ["create","favicon","pack"],
  input: "images",
  output: "files",
  fields: {},
  examples: [{"prompt":"Create favicon pack"},{"prompt":"Generate favicon ZIP"},{"prompt":"Make website favicon icons"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/image-compositions")).run(step, data);
