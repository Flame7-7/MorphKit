import { defineTool, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfInfo",
  category: "PDF",
  title: "PDF information",
  description: "Show the size, page count, title, and author.",
  aliases: ["Inspect a PDF document","Show PDF metadata and size"],
  keywords: ["pdf","information"],
  input: "pdfs",
  output: "text",
  fields: {},
  examples: [{"prompt":"PDF information"},{"prompt":"Inspect a PDF document"},{"prompt":"Show PDF metadata and size"}],
});

export const run: RunTool = async (step, data) => (await import("../../lib/pdf-operations")).run(step, data);
