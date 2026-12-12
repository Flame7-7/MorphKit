import { defineTool, requireFiles, type RunTool } from "../types";

export type Sheet = { page: number; rotation: number };

export const metadata = defineTool({
  id: "pdfOrganize", category: "PDF", title: "Organize PDF pages",
  description: "Drag page thumbnails to reorder, rotate, duplicate or remove pages from a PDF.",
  aliases: ["Organise PDF pages", "PDF organizer", "Manage PDF pages", "Organize PDF"],
  keywords: ["organize", "organise", "organizer", "thumbnails", "pdf"],
  patterns: [/\b(?:organi[sz]e[rs]?|manage|sort)\b.*\b(?:pdfs?|pages?)\b/i],
  context: /\bpdfs?\b/i,
  input: "pdfs", output: "pdfs", fields: {},
  examples: [{ prompt: "Organize PDF pages" }, { prompt: "Manage PDF pages" }, { prompt: "PDF organizer" }],
});

export const run: RunTool = async (_, data) => {
  const files = requireFiles(data);
  if (files.length !== 1) throw new Error("Organize one PDF at a time.");
  const layout = data.kind === "pdfs" && data.layout;
  if (!layout || !layout.length || layout.length > 500) throw new Error("Keep between 1 and 500 pages.");
  const { PDFDocument, degrees } = await import("pdf-lib");
  const source = await PDFDocument.load(await files[0].arrayBuffer());
  const output = await PDFDocument.create();
  const indices = layout.map(({ page, rotation }) => {
    if (!Number.isInteger(page) || page < 1 || page > source.getPageCount() || ![0,90,180,270].includes(rotation))
      throw new Error("Invalid page or rotation.");
    return page - 1;
  });
  // One copy pass shares fonts and image streams across pages.
  const pages = await output.copyPages(source, indices);
  pages.forEach((page, index) => {
    page.setRotation(degrees((page.getRotation().angle + layout[index].rotation) % 360));
    output.addPage(page);
  });
  const name = files[0].name.replace(/\.pdf$/i, "") + "-organized.pdf";
  return { kind: "pdfs", files: [new File([new Uint8Array(await output.save())], name, { type: "application/pdf" })] };
};
