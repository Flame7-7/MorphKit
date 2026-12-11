import { concatTransformationMatrix, degrees, PDFDocument, popGraphicsState, pushGraphicsState } from "pdf-lib";
import { zipSync } from "fflate";
import { imageOrientation, orientationMatrix } from "./image-orientation";
import { fileStem, renderImage } from "./image-tools";
import { parsePages, type Step } from "./workflow";

const pageLimit = 2000;

export function isPdf(file: File) {
  return file.type === "application/pdf" || (!file.type && /\.pdf$/i.test(file.name));
}

async function openPdf(file: File) {
  let pdf: PDFDocument;
  try {
    pdf = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  } catch {
    throw new Error("Couldn’t open “" + file.name + "”. Use a valid PDF without a password.");
  }
  if (!pdf.getPageCount() || pdf.getPageCount() > pageLimit) {
    throw new Error("Each PDF must contain between 1 and " + pageLimit + " pages.");
  }
  return pdf;
}

async function pdfFile(pdf: PDFDocument, name: string) {
  return new File([new Uint8Array(await pdf.save())], name, { type: "application/pdf" });
}

export async function runPdf(step: Step, files: File[]) {
  if (step.tool === "imagesToPdf") {
    const output = await PDFDocument.create();
    for (const file of files) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte);
      const orientation = jpeg || png ? imageOrientation(bytes, jpeg) : 1;
      const image = jpeg ? await output.embedJpg(bytes) : await output.embedPng(png ? bytes :
        await (await renderImage(file, { tool: "imageConvert", options: { format: "png" } })).arrayBuffer());
      const fit = Math.min(1, 1440 / Math.max(image.width, image.height));
      const { width, height } = image.scale(fit);
      const page = output.addPage(orientation >= 5 ? [height, width] : [width, height]);
      page.pushOperators(pushGraphicsState(), concatTransformationMatrix(...orientationMatrix(orientation, width, height)));
      page.drawImage(image, { x: 0, y: 0, width, height });
      page.pushOperators(popGraphicsState());
    }
    return [await pdfFile(output, "images.pdf")];
  }
  if (step.tool === "pdfMerge") {
    const output = await PDFDocument.create();
    for (const file of files) {
      const pdf = await openPdf(file);
      if (output.getPageCount() + pdf.getPageCount() > pageLimit) {
        throw new Error("A merged PDF can contain up to " + pageLimit + " pages.");
      }
      const pages = await output.copyPages(pdf, pdf.getPageIndices());
      for (const page of pages) output.addPage(page);
    }
    return [await pdfFile(output, "merged.pdf")];
  }

  const result: File[] = [];
  for (const file of files) {
    const pdf = await openPdf(file);
    if (step.tool === "pdfExtract") {
      const output = await PDFDocument.create();
      const pages = parsePages(String(step.options.pages), pdf.getPageCount());
      for (const page of await output.copyPages(pdf, pages)) output.addPage(page);
      result.push(await pdfFile(output, fileStem(file.name) + "-pages.pdf"));
    } else {
      for (const page of pdf.getPages()) {
        page.setRotation(degrees((page.getRotation().angle + Number(step.options.rotation)) % 360));
      }
      result.push(await pdfFile(pdf, fileStem(file.name) + "-rotated.pdf"));
    }
  }
  return result;
}

export async function createZip(files: File[]) {
  const entries: Record<string, Uint8Array> = Object.create(null);
  const used = new Set<string>();
  for (const file of files) {
    const safe = file.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
      .replace(/^[. ]+|[. ]+$/g, "") || "file";
    const stem = fileStem(safe);
    const extension = safe.slice(stem.length);
    let name = safe;
    let occurrence = 2;
    while (used.has(name.toLowerCase())) name = stem + "-" + occurrence++ + extension;
    used.add(name.toLowerCase());
    entries[name] = new Uint8Array(await file.arrayBuffer());
  }
  return new File([new Uint8Array(zipSync(entries, { level: 3 }))], "morphkit.zip", { type: "application/zip" });
}
