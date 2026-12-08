import { requireFiles, requireText, type RunTool } from "../types";

export const text: RunTool = async (step, data) => {
  const { runText } = await import("../../lib/text-tools");
  return { kind: "text", text: await runText(step, requireText(data)) };
};

export const image: RunTool = async (step, data) => {
  const { renderImage } = await import("../../lib/image-tools");
  const files = [];
  for (const file of requireFiles(data)) files.push(await renderImage(file, step));
  return { kind: "images", files };
};

export const pdf: RunTool = async (step, data) => {
  const { runPdf } = await import("../../lib/file-tools");
  return { kind: "pdfs", files: await runPdf(step, requireFiles(data)) };
};

export const zip: RunTool = async (_step, data) => {
  const { createZip } = await import("../../lib/file-tools");
  const files = data.kind === "text" ? [new File([data.text], "result.txt", { type: "text/plain" })] : requireFiles(data);
  return { kind: "files", files: [await createZip(files)] };
};

export const qr: RunTool = async (_step, data) => {
  const { generateQr } = await import("../../lib/image-tools");
  return { kind: "images", files: [await generateQr(requireText(data))] };
};

export const video: RunTool = async (step, data) => {
  const { processVideo } = await import(/* webpackChunkName: "heavy-media" */ "../../lib/media-tools");
  return { kind: "video", files: await processVideo(step, requireFiles(data)) };
};

export const audio: RunTool = async (step, data) => {
  const result = await video(step, data);
  return { kind: "audio", files: requireFiles(result) };
};

export const imageOcr: RunTool = async (_step, data) => {
  const { readImages } = await import(/* webpackChunkName: "heavy-ocr-tools" */ "../../lib/ocr-tools");
  return { kind: "text", text: await readImages(requireFiles(data)) };
};

export const pdfText: RunTool = async (_step, data) => {
  const { readPdfs } = await import(/* webpackChunkName: "heavy-ocr-tools" */ "../../lib/ocr-tools");
  return { kind: "text", text: await readPdfs(requireFiles(data)) };
};

export const background: RunTool = async (_step, data) => {
  const { removeBackground } = await import(/* webpackChunkName: "heavy-vision" */ "../../lib/vision-tools");
  const files = [];
  for (const file of requireFiles(data)) files.push(await removeBackground(file));
  return { kind: "images", files };
};

export const faces: RunTool = async (step, data) => {
  const { blurFaces } = await import(/* webpackChunkName: "heavy-vision" */ "../../lib/vision-tools");
  const files = [];
  for (const file of requireFiles(data)) files.push(await blurFaces(file, Number(step.options.strength)));
  return { kind: "images", files };
};
