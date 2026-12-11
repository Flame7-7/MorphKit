import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";

const origin = process.env.MORPHKIT_DEMO_URL ?? "http://127.0.0.1:3000";
const docs = new URL("../docs/", import.meta.url);
const executablePath = process.env.MORPHKIT_BROWSER_PATH;
const command = "remove the background, crop to a square, compress to 200KB, zip it";
const photo = await readFile(new URL("../public/demo/portrait.webp", import.meta.url));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const browser = await chromium.launch({ executablePath });
await mkdir(docs, { recursive: true });

try {
  const page = await browser.newPage({ viewport: { width: 1040, height: 820 }, colorScheme: "light" });
  const client = await page.context().newCDPSession(page);
  const frames = [];
  client.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ bytes: Buffer.from(data, "base64"), time: metadata.timestamp ?? Date.now() / 1000 });
    void client.send("Page.screencastFrameAck", { sessionId }).catch(() => undefined);
  });
  await page.goto(origin);
  await page.evaluate(() => document.fonts.ready);
  await client.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: 1040, maxHeight: 820 });
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.focus();
  await expect(editor).toHaveAttribute("autocapitalize", "off");
  await page.keyboard.type(command, { delay: 48 });
  const skip = page.getByRole("button", { name: "Not now", exact: true });
  await expect(skip).toBeVisible();
  await skip.click();
  const drop = page.getByRole("button", { name: /Drop images here/ });
  await expect(drop).toBeVisible();
  await drop.evaluate(async (target, encoded) => {
    const contents = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([contents], { type: "image/webp" }));
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const drawing = canvas.getContext("2d");
    if (!drawing) throw new Error("Could not prepare the PNG fixture.");
    drawing.drawImage(bitmap, 0, 0);
    bitmap.close();
    const png = await canvas.convertToBlob({ type: "image/png" });
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([png], "portrait.png", { type: "image/png" }));
    target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }));
  }, photo.toString("base64"));
  await page.getByRole("button", { name: "Run workflow" }).click();
  const comparison = page.getByRole("slider", { name: "Compare before and after" });
  await expect(comparison).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole("link", { name: "Download morphkit.zip" })).toBeVisible();
  for (const value of ["45", "30", "60", "48"]) {
    await comparison.fill(value);
    await wait(300);
  }
  await page.screenshot({ path: fileURLToPath(new URL("morphkit-desktop.png", docs)), fullPage: true });
  await wait(1800);
  await client.send("Page.stopScreencast");
  const first = frames[0]?.time;
  if (first === undefined) throw new Error("Chrome did not deliver screencast frames.");
  const fps = 24;
  const end = Math.max(frames.at(-1).time - first + 1.8, 10);
  const ffmpeg = spawn(process.env.FFMPEG_PATH ?? "ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(fps),
    "-vcodec", "mjpeg", "-i", "-", "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2",
    "-c:v", "libx264", "-preset", "fast", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    fileURLToPath(new URL("demo.mp4", docs)),
  ], { stdio: ["pipe", "inherit", "inherit"] });
  const exit = once(ffmpeg, "exit");
  const errors = once(ffmpeg.stdin, "error").then(([error]) => { throw error; });
  const images = [];
  for (let time = 0, index = 0; time < end; time += 1 / fps) {
    while (frames[index + 1]?.time - first <= time) index++;
    images.push(frames[index].bytes);
  }
  ffmpeg.stdin.end(Buffer.concat(images));
  const [code] = await Promise.race([exit, errors]);
  if (code !== 0) throw new Error("FFmpeg exited with status " + code);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.screenshot({ path: fileURLToPath(new URL("morphkit-desktop-dark.png", docs)), fullPage: true });

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark" });
  await mobile.goto(origin + "/t/barcode");
  await mobile.getByRole("textbox", { name: "Describe a task" }).focus();
  await mobile.getByRole("button", { name: "Not now", exact: true }).click();
  await mobile.getByRole("textbox", { name: "Input text" }).fill("MORPHKIT-2026");
  await expect(mobile.getByRole("link", { name: "Download code128.png" })).toBeVisible();
  await mobile.screenshot({ path: fileURLToPath(new URL("morphkit-mobile.png", docs)), fullPage: true });
} finally {
  await browser.close();
}
