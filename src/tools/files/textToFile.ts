import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "textToFile",
  category: "Files",
  title: "Text to file",
  description: "Export your text under a chosen name and extension.",
  aliases: ["Download text as a file","Make a file from text"],
  keywords: ["text","file"],
  input: "text",
  output: "files",
  fields: {"name":{"type":"text","label":"Base filename","max":120,"default":"result"},"extension":{"type":"select","label":"Extension","values":["txt","md","json","csv"],"default":"txt"}},
  examples: [{"prompt":"Text to file"},{"prompt":"Download text as a file"},{"prompt":"Make a file from text"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-files")).run(step, data);
