import QRCode from "qrcode";
import type { Step } from "./workflow";

export const imageAccept = "image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp";
const imageExtension = /\.(png|jpe?g|webp)$/i;
const supportedMimes = new Set(["image/png", "image/jpeg", "image/webp"]);
const opaque = "image/jpeg";

export function isImage(file: File) {
  return supportedMimes.has(file.type) || (!file.type && imageExtension.test(file.name));
}

export function fileStem(name: string) {
  return name.replace(/\.[^.]+$/, "") || name;
}

export function surface(width: number, height: number) {
  if (width > 8192 || height > 8192 || width * height > 32_000_000) {
    throw new Error("Images are limited to 8,192 pixels per side and 32 megapixels.");
  }
  const canvas = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(width, height) :
    Object.assign(document.createElement("canvas"), { width, height });
  const drawing = canvas.getContext("2d");
  if (!drawing) throw new Error("The browser could not create an image canvas.");
  return { canvas, drawing };
}

export async function exportImage(canvas: HTMLCanvasElement | OffscreenCanvas, type: string, quality: number) {
  const blob = "convertToBlob" in canvas ? await canvas.convertToBlob({ type, quality }) :
    await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  if (!blob || blob.type !== type) throw new Error("This browser can’t export " + type.split("/")[1] + " images.");
  return blob;
}

export async function decodeImage(file: File) {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return { image: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
  }
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    return { image, width: image.naturalWidth, height: image.naturalHeight, release: () => URL.revokeObjectURL(url) };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export async function renderImage(file: File, step: Step): Promise<File> {
  let decoded: Awaited<ReturnType<typeof decodeImage>>;
  try {
    decoded = await decodeImage(file);
  } catch {
    throw new Error("Couldn’t open “" + file.name + "” as an image.");
  }
  try {
    let { width, height } = decoded;
    const originalType = supportedMimes.has(file.type) ? file.type :
      "image/" + (imageExtension.exec(file.name)?.[1].toLowerCase().replace("jpg", "jpeg") ?? "png");
    let type = originalType;
    let quality = 0.92;
    let rotation = 0;
    let crop: { x: number; y: number; width: number; height: number } | undefined;
    if (step.tool === "imageResize") {
      const size = Number(step.options.width);
      if (step.options.axis === "percent") {
        const scale = Number(step.options.percent ?? 50) / 100;
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      } else if (step.options.axis === "height") {
        width = Math.max(1, Math.round(width * size / height));
        height = size;
      } else {
        height = Math.max(1, Math.round(height * size / width));
        width = size;
      }
    }
    if (step.tool === "imageCrop") {
      const [horizontal, vertical] = String(step.options.aspect).split(":").map(Number);
      const ratio = horizontal / vertical;
      width = Math.max(1, Math.min(width, Math.round(height * ratio)));
      height = Math.max(1, Math.min(height, Math.round(width / ratio)));
      const origin = (dimension: number, cropSize: number, center: number) =>
        Math.max(0, Math.min(dimension - cropSize, Math.round(dimension * center / 100 - cropSize / 2)));
      crop = { x: origin(decoded.width, width, Number(step.options.centerX)),
        y: origin(decoded.height, height, Number(step.options.centerY)), width, height };
    }
    if (step.tool === "imageConvert") type = "image/" + step.options.format;
    if (step.tool === "imageCompress") {
      type = originalType === opaque ? opaque : "image/webp";
      quality = Number(step.options.quality) / 100;
    }
    if (step.tool === "imageRotate") rotation = Number(step.options.rotation);
    const turned = rotation === 90 || rotation === 270;
    const { canvas, drawing } = surface(turned ? height : width, turned ? width : height);
    if (type === opaque) {
      drawing.fillStyle = "#fff";
      drawing.fillRect(0, 0, canvas.width, canvas.height);
    }
    drawing.translate(canvas.width / 2, canvas.height / 2);
    drawing.rotate(rotation * Math.PI / 180);
    if (crop) drawing.drawImage(decoded.image, crop.x, crop.y, crop.width, crop.height, -width / 2, -height / 2, width, height);
    else drawing.drawImage(decoded.image, -width / 2, -height / 2, width, height);
    if (step.tool === "imageGrayscale") {
      const pixels = drawing.getImageData(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const gray = Math.round(0.2126 * pixels.data[i] + 0.7152 * pixels.data[i + 1] + 0.0722 * pixels.data[i + 2]);
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = gray;
      }
      drawing.putImageData(pixels, 0, 0);
    }
    const limit = step.tool === "imageCompress" ? Number(step.options.targetKB ?? 0) * 1000 : 0;
    const blob = limit ? await encodeToSize(canvas, type, limit) : await exportImage(canvas, type, quality);
    const extension = type === opaque ? "jpg" : type.split("/")[1];
    return new File([blob], fileStem(file.name) + "." + extension, { type });
  } finally {
    decoded.release();
  }
}

async function encodeToSize(canvas: HTMLCanvasElement | OffscreenCanvas, type: string, limit: number) {
  let lo = 1;
  let hi = 100;
  let best: Blob | undefined;
  while (lo <= hi) {
    const middle = Math.floor((lo + hi) / 2);
    const result = await exportImage(canvas, type, middle / 100);
    if (result.size <= limit) {
      best = result;
      lo = middle + 1;
    } else {
      hi = middle - 1;
    }
  }
  if (!best) throw new Error("This image cannot reach the target size at its current dimensions. Add a resize step first.");
  return best;
}

export async function generateQr(text: string) {
  let qr: ReturnType<typeof QRCode.create>;
  try {
    qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  } catch {
    throw new Error("Enter a shorter link or message for the QR code.");
  }
  const margin = 4;
  const unit = Math.max(2, Math.floor(420 / (qr.modules.size + 2 * margin)));
  const edge = (qr.modules.size + 2 * margin) * unit;
  const { canvas, drawing } = surface(edge, edge);
  drawing.fillStyle = "#fff";
  drawing.fillRect(0, 0, edge, edge);
  drawing.fillStyle = "#000";
  for (let row = 0; row < qr.modules.size; row++) {
    for (let col = 0; col < qr.modules.size; col++) {
      if (qr.modules.get(row, col)) drawing.fillRect((col + margin) * unit, (row + margin) * unit, unit, unit);
    }
  }
  return new File([await exportImage(canvas, "image/png", 1)], "morphkit-qr.png", { type: "image/png" });
}
