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
  if (!drawing || !("drawImage" in drawing)) throw new Error("The browser could not create an image canvas.");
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

function pixelate(pixels: ImageData, size: number) {
  const { data, width, height } = pixels;
  for (let top = 0; top < height; top += size) {
    for (let left = 0; left < width; left += size) {
      const bottom = Math.min(height, top + size);
      const right = Math.min(width, left + size);
      const count = (bottom - top) * (right - left);
      let red = 0;
      let green = 0;
      let blue = 0;
      let alpha = 0;
      for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
          const index = (y * width + x) * 4;
          const opacity = data[index + 3];
          red += data[index] * opacity;
          green += data[index + 1] * opacity;
          blue += data[index + 2] * opacity;
          alpha += opacity;
        }
      }
      for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
          const index = (y * width + x) * 4;
          data[index] = alpha ? red / alpha : 0;
          data[index + 1] = alpha ? green / alpha : 0;
          data[index + 2] = alpha ? blue / alpha : 0;
          data[index + 3] = alpha / count;
        }
      }
    }
  }
}

function applyPixels(drawing: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, width: number, height: number, step: Step) {
  const pixels = drawing.getImageData(0, 0, width, height);
  const { data } = pixels;
  if (step.tool === "imagePixelate") {
    pixelate(pixels, Number(step.options.size));
  } else if (step.tool === "imageRound") {
    const radius = Math.min(width, height) * Number(step.options.radius) / 100;
    for (let y = 0; y < height; y++) {
      const dy = Math.max(radius - y - 0.5, y + 0.5 - (height - radius), 0);
      for (let x = 0; x < width; x++) {
        const dx = Math.max(radius - x - 0.5, x + 0.5 - (width - radius), 0);
        if (dx && dy) {
          const coverage = Math.max(0, Math.min(1, radius + 0.5 - Math.hypot(dx, dy)));
          data[(y * width + x) * 4 + 3] *= coverage;
        }
      }
    }
  } else {
    const brightness = Number(step.options.brightness ?? 0) * 2.55;
    const contrast = (1 + Number(step.options.contrast ?? 0) / 100) ** 2;
    const saturation = 1 + Number(step.options.saturation ?? 0) / 100;
    for (let i = 0; i < data.length; i += 4) {
      const red = data[i];
      const green = data[i + 1];
      const blue = data[i + 2];
      if (step.tool === "imageSepia") {
        data[i] = .393 * red + .769 * green + .189 * blue;
        data[i + 1] = .349 * red + .686 * green + .168 * blue;
        data[i + 2] = .272 * red + .534 * green + .131 * blue;
      } else if (step.tool === "imageInvert") {
        data[i] = 255 - red;
        data[i + 1] = 255 - green;
        data[i + 2] = 255 - blue;
      } else if (step.tool === "imageAdjust" || step.tool === "imageEdit") {
        const gray = .2126 * red + .7152 * green + .0722 * blue;
        data[i] = (gray + (red - gray) * saturation - 128) * contrast + 128 + brightness;
        data[i+1] = (gray + (green - gray) * saturation - 128) * contrast + 128 + brightness;
        data[i+2] = (gray + (blue - gray) * saturation - 128) * contrast + 128 + brightness;
      } else {
        const gray = Math.round(.2126 * red + .7152 * green + .0722 * blue);
        data[i] = data[i + 1] = data[i + 2] = gray;
      }
    }
  }
  drawing.putImageData(pixels, 0, 0);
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
    const edit = step.tool === "imageEdit";
    if (step.tool === "imageCrop" || edit && step.options.aspect !== "Original") {
      const [horizontal, vertical] = String(step.options.aspect).split(":").map(Number);
      const ratio = horizontal / vertical;
      width = Math.max(1, Math.min(width, Math.round(height * ratio)));
      height = Math.max(1, Math.min(height, Math.round(width / ratio)));
      const origin = (dimension: number, cropSize: number, center: number) =>
        Math.max(0, Math.min(dimension - cropSize, Math.round(dimension * center / 100 - cropSize / 2)));
      crop = { x: origin(decoded.width, width, Number(step.options.centerX ?? 50)),
        y: origin(decoded.height, height, Number(step.options.centerY ?? 50)), width, height };
    }
    if (step.tool === "imageConvert" || edit) {
      type = "image/" + step.options.format;
      quality = Number(step.options.quality ?? 92) / 100;
    }
    if (step.tool === "imageRound") {
      type = originalType === "image/webp" ? originalType : "image/png";
      if (step.options.radius === 50) {
        const edge = Math.min(width, height);
        crop = { x: (width - edge) / 2, y: (height - edge) / 2, width: edge, height: edge };
        width = height = edge;
      }
    }
    if (step.tool === "imageCompress") {
      type = originalType === opaque ? opaque : "image/webp";
      quality = Number(step.options.quality) / 100;
    }
    if (step.tool === "imageRotate" || edit) rotation = Number(step.options.rotation);
    const turned = rotation === 90 || rotation === 270;
    const { canvas, drawing } = surface(turned ? height : width, turned ? width : height);
    if (type === opaque) {
      drawing.fillStyle = "#fff";
      drawing.fillRect(0, 0, canvas.width, canvas.height);
    }
    drawing.translate(canvas.width / 2, canvas.height / 2);
    drawing.rotate(rotation * Math.PI / 180);
    if (step.tool === "imageFlip" || edit && step.options.mirror !== "Off") {
      const vertical = step.options.direction === "vertical" || step.options.mirror === "Vertical";
      drawing.scale(vertical ? 1 : -1, vertical ? -1 : 1);
    }
    if (crop) drawing.drawImage(decoded.image, crop.x, crop.y, crop.width, crop.height, -width / 2, -height / 2, width, height);
    else drawing.drawImage(decoded.image, -width / 2, -height / 2, width, height);
    if (step.tool === "imageGrayscale" || step.tool === "imageSepia" || step.tool === "imageInvert" ||
      step.tool === "imageAdjust" || edit && (step.options.saturation || step.options.contrast || step.options.brightness) || step.tool === "imagePixelate" || step.tool === "imageRound") {
      applyPixels(drawing, canvas.width, canvas.height, step);
    }
    if (step.tool === "imageWatermark") {
      const shortEdge = Math.min(width, height);
      const fontSize = Math.max(1, Math.round(shortEdge * .05));
      const inset = Math.max(1, Math.round(shortEdge * .035));
      drawing.resetTransform();
      drawing.globalAlpha = Number(step.options.opacity) / 100;
      drawing.font = "600 " + fontSize + "px sans-serif";
      drawing.fillStyle = "#fff";
      drawing.shadowColor = "rgba(0, 0, 0, .9)";
      drawing.shadowBlur = fontSize * .2;
      drawing.shadowOffsetY = fontSize * .1;
      drawing.textAlign = "right";
      drawing.textBaseline = "bottom";
      drawing.fillText(String(step.options.text), Math.max(1, width - inset), Math.max(1, height - inset), Math.max(1, width - inset * 2));
    }
    const limit = step.tool === "imageCompress" ? Number(step.options.targetKB ?? 0) * 1000 : 0;
    const blob = limit ? await encodeToSize(canvas, type, limit) : await exportImage(canvas, type, quality);
    const extension = type === opaque ? "jpg" : type.split("/")[1];
    return new File([blob], fileStem(file.name) + (edit ? "-edited." : ".") + extension, { type });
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
