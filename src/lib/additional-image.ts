import { decodeImage, exportImage, fileStem, surface } from "./image-tools";
import { requireFiles, requireText, type RunTool } from "../tools/types";

export const makeImage: RunTool = async (step, data) => {
  const files = [];
  for (const file of requireFiles(data)) {
    const image = await decodeImage(file);
    try {
      const ico = step.tool === "imageIco";
      const edge = Number(step.options.size ?? 128);
      const { canvas, drawing } = ico ? surface(edge, edge) : surface(image.width, image.height);
      if (ico) {
        const fit = edge / Math.max(image.width, image.height);
        drawing.drawImage(image.image, (edge - image.width * fit) / 2, (edge - image.height * fit) / 2, image.width * fit, image.height * fit);
        const png = await exportImage(canvas, "image/png", 1);
        const header = new DataView(new ArrayBuffer(22));
        header.setUint16(2, 1, true);
        header.setUint16(4, 1, true);
        header.setUint8(6, edge === 256 ? 0 : edge);
        header.setUint8(7, edge === 256 ? 0 : edge);
        header.setUint16(10, 1, true);
        header.setUint16(12, 32, true);
        header.setUint32(14, png.size, true);
        header.setUint32(18, 22, true);
        files.push(new File([header.buffer, png], fileStem(file.name) + ".ico", { type: "image/x-icon" }));
      } else {
        const pixels = Math.max(1, Number(step.options.radius));
        const small = surface(Math.max(1, Math.ceil(image.width / pixels)), Math.max(1, Math.ceil(image.height / pixels)));
        small.drawing.drawImage(image.image, 0, 0, small.canvas.width, small.canvas.height);
        drawing.imageSmoothingQuality = "high";
        drawing.drawImage(small.canvas, 0, 0, image.width, image.height);
        files.push(new File([await exportImage(canvas, "image/png", 1)], fileStem(file.name) + "-blurred.png", { type: "image/png" }));
      }
    } finally {
      image.release();
    }
  }
  return { kind: "images", files };
};

export const wordCloud: RunTool = async (_step, data) => {
  const counts = new Map<string, number>();
  for (const word of requireText(data).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? []) {
    const short = word.slice(0, 32);
    counts.set(short, (counts.get(short) ?? 0) + 1);
  }
  const words = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 40);
  if (!words.length) throw new Error("Enter at least one word with two or more characters.");
  const { canvas, drawing } = surface(1000, 640);
  drawing.fillStyle = "#fafafa";
  drawing.fillRect(0, 0, 1000, 640);
  let x = 46;
  let baseline = 76;
  let rowHeight = 35;
  for (const [index, [word, count]] of words.entries()) {
    const size = 22 + Math.round(37 * (count / words[0][1]) ** .6);
    drawing.font = "600 " + size + "px sans-serif";
    const width = Math.min(900, drawing.measureText(word).width);
    if (x + width > 954) { x = 46; baseline += rowHeight + 13; rowHeight = 35; }
    if (baseline > 600) break;
    drawing.fillStyle = ["#17233c", "#375870", "#69507d", "#216055"][index % 4];
    drawing.fillText(word, x, baseline, width);
    x += width + 18;
    rowHeight = Math.max(rowHeight, size);
  }
  return { kind: "images", files: [new File([await exportImage(canvas, "image/png", 1)], "word-cloud.png", { type: "image/png" })] };
};
