import type { Worker as OcrWorker } from "tesseract.js";

export async function createOcr() {
  const { createWorker, OEM } = await import(/* webpackChunkName: "heavy-ocr" */ "tesseract.js");
  return createWorker("eng", OEM.LSTM_ONLY, {
    workerPath: "/runtime/ocr/worker.min.js",
    corePath: new URL("/runtime/ocr/", location.origin).href,
    langPath: new URL("/models/ocr/", location.origin).href,
    gzip: false,
    workerBlobURL: false,
  });
}

export async function readImages(files: File[]) {
  const worker = await createOcr();
  try {
    const texts = [];
    for (const file of files) texts.push((await worker.recognize(file)).data.text.trim());
    return texts.join("\n\n");
  } finally {
    await worker.terminate();
  }
}

export async function readPdfs(files: File[]) {
  const main = new URL("/runtime/pdf/pdf.min.mjs", location.origin).href;
  const pdfjs = await import(/* webpackIgnore: true */ main) as typeof import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/runtime/pdf/pdf.worker.min.mjs";
  const results: string[] = [];
  let ocr: OcrWorker | undefined;
  let pages = 0;
  try {
    for (const file of files) {
      const request = pdfjs.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
        cMapUrl: "/runtime/pdf/cmaps/",
        cMapPacked: true,
        standardFontDataUrl: "/runtime/pdf/standard_fonts/",
        wasmUrl: "/runtime/pdf/wasm/",
        isEvalSupported: false,
      });
      try {
        const pdf = await request.promise;
        pages += pdf.numPages;
        if (pages > 20) throw new Error("Text extraction supports up to 20 PDF pages per workflow.");
        for (let index = 1; index <= pdf.numPages; index++) {
          const page = await pdf.getPage(index);
          const text = (await page.getTextContent()).items.map((item) => "str" in item ?
            item.str + (item.hasEOL ? "\n" : " ") : "").join("").trim();
          if (text) {
            results.push(text);
            continue;
          }
          const native = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: Math.min(2.4, 2200 / Math.max(native.width, native.height)) });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          const context = canvas.getContext("2d");
          if (!context) throw new Error("This browser could not render the scanned page.");
          await page.render({ canvas, canvasContext: context, viewport }).promise;
          ocr ??= await createOcr();
          results.push((await ocr.recognize(canvas)).data.text.trim());
          canvas.width = canvas.height = 0;
        }
      } finally {
        await request.destroy();
      }
    }
    return results.join("\n\n");
  } finally {
    await ocr?.terminate();
  }
}
