import { PDFDict, PDFDocument } from "pdf-lib";
import type { TextItem } from "pdfjs-dist/types/src/display/api";
import { fileStem } from "./image-tools";
import { requireFiles, type RunTool } from "../tools/types";

function normalize(text: string) {
  return text.normalize("NFKC").replace(/\s+/g, " ").toLowerCase();
}

function matchingRuns(items: TextItem[], query: string) {
  let plain = "";
  const spans = items.map((item) => {
    const start = plain.length;
    plain += normalize(item.str);
    const end = plain.length;
    if (item.hasEOL && !plain.endsWith(" ")) plain += " ";
    return { start, end, item };
  });
  const selected = new Set<TextItem>();
  for (let at = plain.indexOf(query); at !== -1; at = plain.indexOf(query, at + 1)) {
    for (const { start, end, item } of spans) {
      if (start < at + query.length && end > at) selected.add(item);
    }
  }
  return selected;
}

export const run: RunTool = async (step, data, context) => {
  const query = normalize(String(step.options.query)).trim();
  if (!query) throw new Error("Enter text to redact.");
  const main = new URL("/runtime/pdf/pdf.min.mjs", location.origin).href;
  const pdfjs = await import(/* webpackIgnore: true */ main) as typeof import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/runtime/pdf/pdf.worker.min.mjs";
  const files: File[] = [];
  let pageCount = 0;
  for (const file of requireFiles(data)) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const source = await PDFDocument.load(bytes, { updateMetadata: false });
    pageCount += source.getPageCount();
    if (pageCount > 24) throw new Error("Redaction supports up to 24 PDF pages per run.");
    const read = pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false,
      standardFontDataUrl: "/runtime/pdf/standard_fonts/", cMapUrl: "/runtime/pdf/cmaps/",
      cMapPacked: true, wasmUrl: "/runtime/pdf/wasm/" });
    try {
      const input = await read.promise;
      const output = await PDFDocument.create();
      let covered = 0;
      for (let index = 1; index <= input.numPages; index++) {
        context?.signal?.throwIfAborted();
        const page = await input.getPage(index);
        const { items, styles } = await page.getTextContent();
        const selected = matchingRuns(items.filter((item): item is TextItem => "str" in item), query);
        const original = source.getPage(index - 1);
        // Links, patterns and Form XObjects can copy private streams from other pages.
        const resources = original.node.Resources();
        const simpleResources = resources?.keys().every((key) => {
          if (key.asString() === "/Font" || key.asString() === "/ProcSet") return true;
          const value = resources.lookup(key);
          return value instanceof PDFDict && value.keys().length === 0;
        }) ?? true;
        if (!selected.size && simpleResources && !original.node.Annots()?.size()) {
          const [unchanged] = await output.copyPages(source, [index - 1]);
          output.addPage(unchanged);
          continue;
        }
        const native = page.getViewport({ scale: 1 });
        const view = page.getViewport({ scale: Math.min(2, 2400 / Math.max(native.width, native.height)) });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(view.width);
        canvas.height = Math.ceil(view.height);
        const drawing = canvas.getContext("2d", { alpha: false });
        if (!drawing) throw new Error("The browser could not render this PDF.");
        try {
          await page.render({ canvas, canvasContext: drawing, viewport: view, annotationMode: pdfjs.AnnotationMode.DISABLE }).promise;
          drawing.fillStyle = "#000";
          for (const item of selected) {
            const [x1, y1, x2, y2, x, y] = pdfjs.Util.transform(view.transform, item.transform);
            const baseline = Math.hypot(x1, y1);
            const height = Math.hypot(x2, y2);
            const width = item.width * view.scale;
            if (styles[item.fontName]?.vertical || ![height, width, baseline, x, y].every(Number.isFinite) ||
              baseline <= 0 || height <= 0 || width <= 0) {
              throw new Error("A matching text run has unsupported geometry. No output was saved.");
            }
            drawing.setTransform(x1 / baseline, y1 / baseline, x2 / height, y2 / height, x, y);
            // Cover the full run with room for glyph overhangs and descenders.
            drawing.fillRect(-height, -height, width + 2 * height, 2.5 * height);
            covered++;
          }
          const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
          if (!png) throw new Error("Could not export a redacted page.");
          const image = await output.embedPng(await png.arrayBuffer());
          output.addPage([native.width, native.height]).drawImage(image, { x: 0, y: 0, width: native.width, height: native.height });
        } finally { canvas.width = canvas.height = 0; }
      }
      if (!covered) throw new Error("No searchable match in " + file.name + ". Scanned pages need an OCR text layer.");
      files.push(new File([new Uint8Array(await output.save())], fileStem(file.name) + "-redacted.pdf", { type: "application/pdf" }));
    } finally { await read.destroy(); }
  }
  return { kind: "pdfs", files };
};
