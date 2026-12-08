import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "convertLineEndings",
  category: "Files",
  title: "Convert line endings",
  description: "Change line separators to LF or CRLF.",
  aliases: ["Change Unix or Windows line endings","Normalize newlines"],
  keywords: ["convert","line","endings"],
  input: "text",
  output: "text",
  fields: {"mode":{"type":"select","label":"Line endings","values":["LF","CRLF"],"default":"LF"}},
  examples: [{"prompt":"Convert line endings"},{"prompt":"Change Unix or Windows line endings"},{"prompt":"Normalize newlines"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/extra-files")).run(step, data);
