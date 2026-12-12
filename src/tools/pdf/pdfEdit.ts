import { defineTool, requireFiles, type RunTool } from "../types";

export const metadata = defineTool({
  id: "pdfEdit", category: "PDF", title: "Edit PDF",
  description: "Place text, highlight passages and draw a handwritten signature on PDF pages.",
  aliases: ["PDF editor", "Annotate a PDF", "Add text to PDF", "Highlight a PDF", "Write on a PDF"],
  keywords: ["edit", "annotate", "markup", "highlight", "handwrite", "pdf"],
  patterns: [/\b(?:edit(?:or)?|annotate|highlight|markup|write on|add text to|draw on)\b/i],
  context: /\bpdfs?\b/i,
  input: "pdfs", output: "pdfs", fields: {},
  examples: [{ prompt: "Edit PDF" }, { prompt: "Annotate a PDF" }, { prompt: "Highlight a PDF" }],
});

export const run: RunTool = async (_, data) => {
  const files = requireFiles(data);
  if (files.length !== 1) throw new Error("Edit one PDF at a time.");
  if (data.kind !== "pdfs" || !data.annotations?.length) throw new Error("Place text, draw or highlight on a page before saving.");
  const { saveAnnotations } = await import("../../lib/pdf-annotations");
  return { kind: "pdfs", files: [await saveAnnotations(files[0], data.annotations)] };
};
