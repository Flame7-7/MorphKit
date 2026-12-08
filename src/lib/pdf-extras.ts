import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { fileStem } from "./image-tools";
import { requireFiles, type RunTool } from "../tools/types";

export const pageNumbers: RunTool = async (step, data) => {
  const files = [];
  for (const file of requireFiles(data)) {
    const document = await PDFDocument.load(await file.arrayBuffer());
    const font = await document.embedFont(StandardFonts.Helvetica);
    for (const [index, page] of document.getPages().entries()) {
      const value = String(index + Number(step.options.start));
      const size = 10;
      page.drawText(value, { x: (page.getWidth() - font.widthOfTextAtSize(value, size)) / 2, y: 16, font, size, color: rgb(.1, .1, .1) });
    }
    files.push(new File([new Uint8Array(await document.save())], fileStem(file.name) + "-numbered.pdf", { type: "application/pdf" }));
  }
  return { kind: "pdfs", files };
};

export const rasterPdf: RunTool = async (step, data) => {
  const main = new URL("/runtime/pdf/pdf.min.mjs", location.origin).href;
  const pdfjs = await import(/* webpackIgnore: true */ main) as typeof import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/runtime/pdf/pdf.worker.min.mjs";
  const files = [];
  let total = 0;
  for (const file of requireFiles(data)) {
    const request = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()),
      cMapUrl: "/runtime/pdf/cmaps/", cMapPacked: true, standardFontDataUrl: "/runtime/pdf/standard_fonts/",
      wasmUrl: "/runtime/pdf/wasm/", isEvalSupported: false });
    try {
      const input = await request.promise;
      total += input.numPages;
      if (total > 30) throw new Error("Raster operations support up to 30 PDF pages per run.");
      const output = await PDFDocument.create();
      for (let index = 1; index <= input.numPages; index++) {
        const page = await input.getPage(index);
        const native = page.getViewport({ scale: 1 });
        const view = page.getViewport({ scale: Math.min(Number(step.options.dpi ?? 100) / 72, 2200 / Math.max(native.width, native.height)) });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.ceil(view.width));
        canvas.height = Math.max(1, Math.ceil(view.height));
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) throw new Error("This browser cannot render a PDF page.");
        try {
          await page.render({ canvas, canvasContext: context, viewport: view }).promise;
          const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", Number(step.options.quality ?? 60) / 100));
          if (!jpeg) throw new Error("Could not encode this PDF page.");
          const image = await output.embedJpg(await jpeg.arrayBuffer());
          output.addPage([native.width, native.height]).drawImage(image, { x: 0, y: 0, width: native.width, height: native.height });
        } finally { canvas.width = canvas.height = 0; }
      }
      files.push(new File([new Uint8Array(await output.save())], fileStem(file.name) + "-rasterized.pdf", { type: "application/pdf" }));
    } finally { await request.destroy(); }
  }
  return { kind: "pdfs", files };
};
