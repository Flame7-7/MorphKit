import { decodeImage, exportImage, surface } from "./image-tools";

export type Point = { x: number; y: number };
export type Box = Point & { width: number; height: number };
export type Stroke = { kind: "ink"; path: Point[]; color: string; size: number };
export type Note = { kind: "note"; at: Point; color: string; size: number; text: string };
export type Edit = Stroke | Note | { kind: "crop"; box: Box };
export type ImageSource = Awaited<ReturnType<typeof decodeImage>>;
export type Brush = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function bound(value: number, max: number) {
  return Math.min(max, Math.max(0, value));
}

// Quantize only crop edges. A reversed selection must export the same pixels.
export function cropBox(a: Point, b: Point, width: number, height: number): Box {
  const x = bound(Math.round(Math.min(a.x, b.x)), width - 1);
  const y = bound(Math.round(Math.min(a.y, b.y)), height - 1);
  return {x, y, width: Math.max(1, bound(Math.round(Math.max(a.x, b.x)), width) - x),
    height: Math.max(1, bound(Math.round(Math.max(a.y, b.y)), height) - y)};
}

export function cover(source: {width: number; height: number}, width: number, height: number): Box {
  const scale = Math.max(width / source.width, height / source.height);
  return {x: (width - scale * source.width) / 2, y: (height - scale * source.height) / 2,
    width: source.width * scale, height: source.height * scale};
}

export function ink(ctx: Brush, stroke: Stroke) {
  const [start,...rest] = stroke.path;
  ctx.strokeStyle = stroke.color;
  ctx.lineWidth = stroke.size;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(start.x,start.y);
  for (const p of rest) ctx.lineTo(p.x,p.y);
  ctx.stroke();
}

export function compose(ctx: Brush, subject: ImageSource, background: string | ImageSource | undefined, edits: Edit[]) {
  const { width, height } = subject;
  if (typeof background === "string") {
    ctx.fillStyle = background;
    ctx.fillRect(0,0,width,height);
  } else if (background) {
    const box = cover(background, width, height);
    ctx.drawImage(background.image, box.x, box.y, box.width, box.height);
  }
  ctx.drawImage(subject.image, 0, 0);
  for (const edit of edits) {
    if (edit.kind === "ink") ink(ctx,edit);
    if (edit.kind === "note") {
      ctx.fillStyle = edit.color;
      ctx.font = "500 " + edit.size + "px sans-serif";
      ctx.textBaseline = "top";
      ctx.fillText(edit.text, edit.at.x, edit.at.y);
    }
  }
}

export async function loadRaster(file: File) {
  if (!/^image\/(jpeg|png|webp|avif|gif|bmp)$/i.test(file.type) &&
    (file.type || !/\.(png|jpe?g|webp|avif|gif|bmp)$/i.test(file.name))) throw new Error("Choose a PNG, JPEG, WebP or other raster image.");
  if (file.size > 64 * 1024 ** 2) throw new Error("Choose a photo under 64 MB.");
  const source = await decodeImage(file);
  if (source.width > 8192 || source.height > 8192 || source.width * source.height > 32_000_000) {
    source.release();
    throw new Error("Use a photo up to 8,192 px per side and 32 megapixels.");
  }
  return source;
}

export async function renderPhoto(subject: ImageSource, background: string | ImageSource | undefined,
  edits: Edit[], crop: Box) {
  const { canvas, drawing } = surface(crop.width, crop.height);
  drawing.translate(-crop.x,-crop.y);
  compose(drawing,subject,background,edits);
  return exportImage(canvas,"image/png",1);
}

// A preview comparison in rendered pixel space. Keep unchanged content visible as context.
export function markChanges(left: Uint8ClampedArray, right: Uint8ClampedArray) {
  if (left.length !== right.length) throw new Error("Both pages must render at the same dimensions.");
  let count = 0;
  for (let i=0;i<left.length;i+=4) {
    if (Math.max(Math.abs(left[i]-right[i]), Math.abs(left[i+1]-right[i+1]), Math.abs(left[i+2]-right[i+2])) > 12) {
      count++;
      left[i] = 215; left[i+1] = 40; left[i+2] = 87;
    } else {
      const gray = 180 + (left[i]+left[i+1]+left[i+2])/10.2;
      left[i] = left[i+1] = left[i+2] = gray;
    }
  }
  return count;
}
