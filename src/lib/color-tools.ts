import { requireFiles, requireText, type RunTool } from "../tools/types";
import { decodeImage, surface } from "./image-tools";

type Color = [number, number, number];
const named: Record<string, string> = { black:"#000000", white:"#ffffff", red:"#ff0000", lime:"#00ff00", blue:"#0000ff",
  yellow:"#ffff00", cyan:"#00ffff", magenta:"#ff00ff", gray:"#808080", navy:"#000080", teal:"#008080", green:"#008000",
  olive:"#808000", silver:"#c0c0c0", orange:"#ffa500", purple:"#800080", maroon:"#800000", pink:"#ffc0cb", tomato:"#ff6347",
  gold:"#ffd700", coral:"#ff7f50", indigo:"#4b0082", skyblue:"#87ceeb", beige:"#f5f5dc", brown:"#a52a2a", rebeccapurple:"#663399" };
const tailwind: Record<string, string> = { "slate-500":"#64748b", "gray-500":"#6b7280", "zinc-500":"#71717a", "neutral-500":"#737373",
  "stone-500":"#78716c", "red-500":"#ef4444", "orange-500":"#f97316", "amber-500":"#f59e0b", "yellow-500":"#eab308",
  "lime-500":"#84cc16", "green-500":"#22c55e", "emerald-500":"#10b981", "teal-500":"#14b8a6", "cyan-500":"#06b6d4",
  "sky-500":"#0ea5e9", "blue-500":"#3b82f6", "indigo-500":"#6366f1", "violet-500":"#8b5cf6", "purple-500":"#a855f7",
  "fuchsia-500":"#d946ef", "pink-500":"#ec4899", "rose-500":"#f43f5e", black:"#000000", white:"#ffffff" };

const bounded = (n: number, max: number) => {
  if (!Number.isFinite(n) || n < 0 || n > max) throw new Error("A color channel is outside the supported range.");
  return n;
};
const rounded = (n: number) => Number(n.toFixed(1));
function toHex([r, g, b]: Color) {
  return "#" + [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
}
function hueRgb(h: number, chroma: number, offset: number): Color {
  const sector = ((h % 360 + 360) % 360) / 60;
  const middle = chroma * (1 - Math.abs(sector % 2 - 1));
  const colors: Color[] = [[chroma, middle, 0], [middle, chroma, 0], [0, chroma, middle], [0, middle, chroma], [middle, 0, chroma], [chroma, 0, middle]];
  const [r, g, b] = colors[Math.floor(sector)];
  return [(r + offset) * 255, (g + offset) * 255, (b + offset) * 255];
}
function fromHsl(h: number, s: number, l: number) {
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  return hueRgb(h, chroma, l - chroma / 2);
}
function rgb(input: string): Color {
  const value = input.trim().toLowerCase();
  const hex = named[value] ?? value;
  if (/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex)) {
    const parts = hex.length === 4 ? hex.slice(1).split("").map((char) => char + char) : hex.slice(1).match(/../g)!;
    return [parseInt(parts[0], 16), parseInt(parts[1], 16), parseInt(parts[2], 16)];
  }
  const match = /^(rgb|hsl|hsv|cmyk)\(([^)]+)\)$/.exec(value);
  if (!match) throw new Error("Enter a HEX, RGB, HSL, HSV, CMYK, or supported named color.");
  const parts = match[2].trim().split(/[,\s]+/);
  if (parts.length !== (match[1] === "cmyk" ? 4 : 3) || parts.some((part) => !/^-?(?:\d+\.?\d*|\.\d+)%?$/.test(part))) throw new Error("Check the color channels.");
  const result = parts.map((part) => Number(part.replace("%", "")));
  const [a, b, c, d] = result;
  if (match[1] === "rgb") return [a, b, c].map((n, i) => parts[i].endsWith("%") ? bounded(n, 100) * 2.55 : bounded(n, 255)) as Color;
  if (match[1] === "hsl") return fromHsl(a, bounded(b, 100) / 100, bounded(c, 100) / 100);
  if (match[1] === "hsv") { const max = bounded(c, 100) / 100; const chroma = bounded(b, 100) * max / 100; return hueRgb(a, chroma, max - chroma); }
  const black = bounded(d, 100) / 100;
  return [a, b, c].map((n) => 255 * (1 - bounded(n, 100) / 100) * (1 - black)) as Color;
}
function coordinates(color: Color) {
  const [r,g,b] = color.map((n) => n / 255);
  const maximum = Math.max(r,g,b), minimum = Math.min(r,g,b);
  const spread = maximum - minimum, light = (maximum + minimum) / 2;
  const hue = !spread ? 0 : (60 * (maximum === r ? (g - b) / spread : maximum === g ? (b - r) / spread + 2 : (r - g) / spread + 4) + 360) % 360;
  return { hue, light, saturation: spread ? spread / (1 - Math.abs(2 * light - 1)) : 0,
    value: maximum, hsvSaturation: maximum ? spread / maximum : 0 };
}
function luminance(color: Color) {
  return color.map((v) => v / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((sum, v, index) => sum + v * [.2126, .7152, .0722][index], 0);
}
function nearest(input: Color, palette: Record<string,string>) {
  const scores = Object.entries(palette).map(([label, value]) => ({ label, value,
    distance: rgb(value).reduce((sum, n, index) => sum + (n - input[index]) ** 2, 0) }));
  const best = scores.sort((a,b) => a.distance - b.distance)[0];
  return best.label + " " + best.value;
}
export async function getPalette(file: File, amount = 5) {
  const image = await decodeImage(file);
  try {
    const scale = Math.min(1, 100 / Math.max(image.width,image.height));
    const { canvas,drawing } = surface(Math.max(1, Math.round(image.width * scale)), Math.max(1, Math.round(image.height * scale)));
    drawing.drawImage(image.image, 0, 0, canvas.width, canvas.height);
    const pixels = drawing.getImageData(0, 0, canvas.width, canvas.height).data;
    const buckets = new Map<number, [number,number,number,number]>();
    for (let i = 0; i < pixels.length; i += 4) {
      const [r,g,b,a] = [pixels[i],pixels[i+1],pixels[i+2],pixels[i+3]];
      if (a < 128) continue;
      const key = (r >>> 5) * 64 + (g >>> 5) * 8 + (b >>> 5);
      const bucket = buckets.get(key) ?? [0,0,0,0];
      bucket[0] += r; bucket[1] += g; bucket[2] += b; bucket[3]++;
      buckets.set(key, bucket);
    }
    if (!buckets.size) throw new Error("The image is fully transparent.");
    return [...buckets.values()].sort((a,b) => b[3] - a[3]).slice(0,amount).map(([r,g,b,n]) => toHex([r/n,g/n,b/n]));
  } finally { image.release(); }
}

export const run: RunTool = async (step, data) => {
  const id: string = step.tool;
  if (id === "colorRandom") {
    const values = crypto.getRandomValues(new Uint8Array(3));
    return { kind: "text", text: toHex([values[0],values[1],values[2]]) };
  }
  if (id === "colorImagePalette" || id === "imageDominantColor") {
    const output = await Promise.all(requireFiles(data).map((file) => getPalette(file, id === "imageDominantColor" ? 1 : Number(step.options.count))));
    return { kind: "text", text: output.map((row) => row.join("\n")).join("\n\n") };
  }
  let text: string;
  if (id === "colorContrast" || id === "colorGradient") {
    if (data.kind !== "textPair") throw new Error("Add two colors.");
    const left = rgb(data.first), right = rgb(data.second);
    if (id === "colorGradient") text = "linear-gradient(" + step.options.angle + "deg, " + toHex(left) + ", " + toHex(right) + ")";
    else {
      const a = luminance(left), b = luminance(right), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      text = ratio.toFixed(2) + ":1\nAA normal text: " + (ratio >= 4.5 ? "Pass" : "Fail");
    }
    return { kind: "text", text };
  }
  const color = rgb(requireText(data));
  const { hue, light, saturation, value, hsvSaturation } = coordinates(color);
  switch (id) {
    case "colorHex": text = toHex(color); break;
    case "colorRgb": text = "rgb(" + color.map(Math.round).join(", ") + ")"; break;
    case "colorHsl": text = "hsl(" + rounded(hue) + ", " + rounded(saturation * 100) + "%, " + rounded(light * 100) + "%)"; break;
    case "colorHsv": text = "hsv(" + rounded(hue) + ", " + rounded(hsvSaturation * 100) + "%, " + rounded(value * 100) + "%)"; break;
    case "colorCmyk": text = "cmyk(" + [...color.map((n) => value ? 1 - n / 255 / value : 0), 1 - value].map((n) => rounded(n * 100) + "%").join(", ") + ")"; break;
    case "colorShades": text = Array.from({length: 9}, (_, i) => toHex(fromHsl(hue, saturation, (i + 1) / 10))).join("\n"); break;
    case "colorComplement": text = [0,180].map((offset) => toHex(fromHsl(hue + offset, saturation, light))).join("\n"); break;
    case "colorAnalogous": text = [-30,0,30].map((offset) => toHex(fromHsl(hue + offset, saturation, light))).join("\n"); break;
    case "colorTriad": text = [0,120,240].map((offset) => toHex(fromHsl(hue + offset, saturation, light))).join("\n"); break;
    case "colorName": text = nearest(color, named); break;
    case "colorTailwind": text = nearest(color, tailwind); break;
    default: throw new Error("Choose a color tool.");
  }
  return { kind: "text", text };
};
