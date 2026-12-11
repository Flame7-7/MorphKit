import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, stat } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { unzipSync } from "fflate";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { camera, wait } from "./camera.mjs";
import { encode, publish } from "./render.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const showcase = process.argv.includes("--showcase");
const slow = !showcase && process.argv.includes("--slow");
const extended = slow || showcase;
const output = resolve(root, showcase ? "docs/launch/showcase" : slow ? "docs/launch/slow" : "docs/launch");
const workDirectory = resolve(root, "test-results/launch");
await mkdir(workDirectory, { recursive: true });
const temp = await mkdtemp(resolve(workDirectory, "take-"));
const photo = await readFile(resolve(root, "public/demo/portrait.webp"));
const feature = "remove the background, crop to a square, compress to 200KB, zip it";
const dark = process.argv.includes("--dark");
const tryOffline = process.argv.includes("--offline");
const siteUrl = process.env.MORPHKIT_DEMO_SITE_URL;
const site = siteUrl ? new URL(siteUrl).href.replace(/^https?:\/\//, "").replace(/\/$/, "") : "";
const command = (page) => page.getByRole("textbox", { name: "Describe a task" });
const run = (page) => page.getByRole("button", { name: "Run workflow" });
const imageDrop = (page) => page.getByRole("button", { name: /Drop images here/ });
const result = (page) => page.getByRole("link", { name: "Download morphkit.zip" });

async function samplePdf(number) {
  const pdf = await PDFDocument.create();
  pdf.setCreationDate(new Date(0));
  pdf.setModificationDate(new Date(0));
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const page = pdf.addPage([300, 380]);
  page.drawRectangle({ x: 20, y: 20, width: 260, height: 340, color: rgb(.92, .94, .92) });
  page.drawText("SAMPLE " + number, { x: 45, y: 304, size: 28, font, color: rgb(.12, .17, .15) });
  return { name: "sample-" + number + ".pdf", type: "application/pdf", bytes: Buffer.from(await pdf.save()).toString("base64") };
}

function fileDrop(target, files) {
  return target.evaluate(async (element, payload) => {
    const dataTransfer = new DataTransfer();
    for (const { name, type, bytes, toPng } of payload) {
      const data = Uint8Array.from(atob(bytes), (byte) => byte.charCodeAt(0));
      let blob = new Blob([data], { type });
      if (toPng) {
        const bitmap = await createImageBitmap(blob);
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        canvas.getContext("2d").drawImage(bitmap, 0, 0);
        bitmap.close();
        blob = await canvas.convertToBlob({ type: "image/png" });
      }
      dataTransfer.items.add(new File([blob], name, { type: blob.type }));
    }
    for (const type of ["dragenter", "dragover", "drop"]) {
      element.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }));
      if (type !== "drop") await new Promise((resolve) => setTimeout(resolve, 65));
    }
    return [...dataTransfer.files].map((file) => file.size);
  }, files);
}

async function observeSearch(context) {
  await context.addInitScript(() => {
    // Observe the real worker's readiness message; forward every operation to native Worker.
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      constructor(url, options) {
        super(url, options);
        if (options?.name !== "morphkit-semantic") return;
        this.addEventListener("message", ({ data }) => {
          if (data.ready || data.error) document.body.dataset.launchSearch = data.error || "ready";
        });
      }
    };
  });
}

const portrait = [{ name: "portrait.png", type: "image/webp", bytes: photo.toString("base64"), toPng: true }];
const pdfs = extended ? [] : await Promise.all([samplePdf(1), samplePdf(2)]);

function typingDelays(minimum, spread) {
  let seed = 1579;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return minimum + seed % spread;
  };
}

async function prep(page) {
  await page.getByRole("textbox", { name: "Describe a task" }).focus();
  await expect(command(page)).toHaveAttribute("autocapitalize", "off");
  await expect(page.locator("body")).toHaveAttribute("data-launch-search", "ready", { timeout: 45_000 });
  await command(page).fill(feature);
  await expect(imageDrop(page)).toBeVisible();
  await fileDrop(imageDrop(page), portrait);
  await run(page).click();
  await expect(result(page)).toBeVisible({ timeout: 120_000 });
  await expect(page.getByRole("slider", { name: "Compare before and after" })).toBeVisible();
}

async function take(browser, origin, name, square) {
  const context = await browser.newContext({
    viewport: { width: square ? 720 : 1280, height: 720 }, deviceScaleFactor: 1.5,
    colorScheme: dark ? "dark" : "light", acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"],
  });
  const foreign = new Set();
  await observeSearch(context);
  const remote = (url) => /^https?:/.test(url) && new URL(url).origin !== origin;
  context.on("request", (request) => { if (remote(request.url())) foreign.add(request.url()); });
  // Chromium's proxy bypass allows only the production server. Routing also records blocked page and worker requests.
  await context.route(/^https?:/, async (route) => {
    const url = route.request().url();
    if (remote(url)) { foreign.add(url); await route.abort("blockedbyclient"); }
    else await route.continue();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const clips = [];
  let captions = [];
  let cameraStart;
  const now = () => Date.now();
  function clip(start, end, speed = 1) {
    if (end > start) clips.push({ start, end, speed });
  }
  const seconds = () => clips.reduce((sum, range) => sum + (range.end - range.start) / range.speed / 1000, 0);
  try {
    await page.goto(origin);
    await prep(page);
    console.log(name + ": real encoder and MODNet warmed");
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    await command(page).focus();
    await expect(command(page)).toHaveAttribute("autocapitalize", "off");
    await expect(page.locator("body")).toHaveAttribute("data-launch-search", "ready", { timeout: 45_000 });
    const c = await camera(page, square, extended);
    const caption = async (text) => { await c.caption(text); captions.push({ text, time: now() }); };
    cameraStart = now();
    await caption(slow ? "Start with a sentence." : "Every file tool. One command bar.");
    await wait(showcase ? 1300 : slow ? 1850 : 2600);
    if (extended) {
      const box = await command(page).boundingBox();
      await c.move(box.x + 19, box.y + (showcase ? box.height + 8 : box.height / 2), showcase ? 420 : 850);
    }
    const typingStart = now();
    const delay = slow ? typingDelays(145, 61) : showcase ? typingDelays(65, 37) : typingDelays(45, 46);
    for (const character of feature) {
      await page.keyboard.insertText(character);
      await wait(delay() + (character === "," ? (slow ? 340 : 120) : 0));
    }
    const typingEnd = now();
    await expect(imageDrop(page)).toBeVisible();
    if (slow) await wait(1000);
    const well = await imageDrop(page).boundingBox();
    await c.move(well.x + well.width / 2 - 135, well.y - 48, 220);
    await page.locator("#launch-drop").evaluate((img) => { img.src = "/demo/portrait.webp"; img.style.display = "block"; });
    await c.move(well.x + 110, well.y + 42, slow ? 830 : 440);
    const [inputBytes] = await fileDrop(imageDrop(page), portrait);
    await page.locator("#launch-drop").evaluate((img) => { img.style.display = "none"; });
    await expect(page.locator(".file-token img")).toBeVisible();
    await wait(slow ? 1050 : 360);
    if (tryOffline) {
      await context.setOffline(true);
      await expect(page.locator("#launch-offline")).toBeVisible();
    }
    await caption("Runs on your device. Nothing is uploaded.");
    await c.click(run(page));
    console.log(name + ": recording the image workflow");
    await expect(page.locator(".pipeline li").first()).toContainText(/Running|Done/);
    const bgStart = now();
    const bg = page.locator(".pipeline li").first();
    if (!extended && !(await bg.innerText()).includes("Done")) {
      await page.locator("#launch-speed").evaluate((label) => { label.hidden = false; });
    }
    await expect(bg).toContainText(/Done|Failed/, { timeout: 90_000 });
    if (!(await bg.innerText()).includes("Done")) throw new Error((await bg.innerText()).trim());
    const bgEnd = now();
    await page.locator("#launch-speed").evaluate((label) => { label.hidden = true; });
    await expect(result(page)).toBeVisible({ timeout: 35_000 });
    const realTimes = await page.locator(".pipeline li small").allTextContents();
    const slider = page.getByRole("slider", { name: "Compare before and after" });
    await expect(slider).toBeVisible();
    await page.locator(".compare-after img").evaluate((img) => img.decode());
    if (tryOffline) await context.setOffline(false);
    await caption(slow ? "One photo, from original to finished ZIP." : "368 tools. Zero uploads.");
    const bounds = await slider.boundingBox();
    const sliderAt = (fraction) => c.move(bounds.x + bounds.width * fraction, bounds.y + bounds.height / 2, slow ? 1050 : 630);
    await sliderAt(.56);
    await c.ripple();
    await page.mouse.down();
    await sliderAt(.22);
    if (slow) await wait(500);
    await sliderAt(.79);
    if (slow) await wait(500);
    await sliderAt(.53);
    await page.mouse.up();
    await expect(slider).not.toHaveValue("56");
    const receipt = await page.locator(".result-actions small").innerText();
    console.log(name + ": verified preview, app receipt " + receipt);
    const resultFrame = now();
    if (slow) await wait(1100);
    const downloaded = page.waitForEvent("download");
    await c.click(result(page));
    const zip = await downloaded;
    const zipPath = resolve(temp, name + ".zip");
    await zip.saveAs(zipPath);
    const zipBytes = (await stat(zipPath)).size;
    const entries = Object.keys(unzipSync(await readFile(zipPath)));
    if (entries.length !== 1 || !entries[0].startsWith("portrait")) throw new Error("Unexpected ZIP contents: " + entries);
    const afterBytes = Math.round((zipBytes - inputBytes) / inputBytes * 100);
    const downloadSize = new Intl.NumberFormat("en", { maximumFractionDigits: 1 }).format(zipBytes / 1000);
    if (!receipt.includes(downloadSize + " KB") || (afterBytes < 0 && !receipt.includes(afterBytes + "%"))) {
      throw new Error("Result receipt does not agree with the downloaded ZIP.");
    }
    const accelerated = !extended && bgEnd - bgStart > 400;
    if (extended) {
      await wait(Math.max(450, cameraStart + (showcase ? 26_400 : 39_600) - now()));
      clip(cameraStart, now());
    } else {
      clip(cameraStart, bgStart);
      clip(bgStart, bgEnd, accelerated ? 4 : 1);
      await wait(Math.max(450, (21.5 - seconds()) * 1000 - (now() - bgEnd)));
      clip(bgEnd, now());
    }
    const timeline = { backgroundStart: (bgStart - cameraStart) / 1000, typingStart: (typingStart - cameraStart) / 1000,
      typingEnd: (typingEnd - cameraStart) / 1000, ...(!slow && { montageStart: seconds() }), run: realTimes, receipt, inputBytes, zipBytes, entries };

    async function montage(label, phrase, action, ready, hold) {
      await command(page).press("Escape");
      await expect(command(page)).toHaveText("");
      const start = now();
      await caption(label);
      if (showcase) {
        const delay = typingDelays(82, 41);
        for (const character of phrase) {
          await page.keyboard.insertText(character);
          await wait(delay());
        }
      } else await command(page).fill(phrase);
      if (action) await action();
      await expect(ready).toBeVisible({ timeout: 15_000 });
      if (showcase) {
        await wait(Math.max(1350, hold - (now() - start)));
        clip(start, now());
        return;
      }
      // Tight cuts remove setup latency, while retaining genuine interactions and results at normal speed.
      const readyTime = now();
      const inPoint = Math.max(start, readyTime - 460);
      await wait(1390 - (readyTime - inPoint));
      clip(inPoint, now());
    }
    if (!slow) {
      await montage("Convert units", "5 km to miles", undefined, page.getByRole("button", { name: /Copy result: 3\.10/ }), 3900);
      await montage("Generate a UUID", "uuid", undefined, page.getByRole("button", { name: /^Copy result: [0-9a-f-]{36}$/ }), 3300);
      await montage("JSON formatter", "format json", async () => {
        const input = page.getByRole("textbox", { name: "Input text" });
        await input.focus();
        await page.evaluate((text) => navigator.clipboard.writeText(text), showcase
          ? '{ "project" : "MorphKit","local":true}'
          : '{ "project":"MorphKit", "local":true, "steps":[4,2,1] }');
        await page.keyboard.press("Control+v");
        await expect(page.locator("textarea[readonly]")).toHaveValue(/\n\s+"project"/);
      }, page.locator("textarea[readonly]"), 5200);
      const formatted = await page.locator("textarea[readonly]").inputValue();
      if (JSON.parse(formatted).project !== "MorphKit" || !formatted.includes("\n")) throw new Error("Expected real formatted JSON.");
    }
    if (!extended) {
      await montage("Merge PDFs", "merge these pdfs", async () => {
        const drop = page.getByRole("button", { name: /Drop PDFs here/ });
        await expect(drop).toBeVisible();
        await fileDrop(drop, pdfs);
        const button = page.getByRole("button", { name: "Run tool" });
        await expect(button).toBeEnabled();
        await c.click(button);
      }, page.getByRole("link", { name: "Download merged.pdf" }));
      const rawPdf = await page.getByRole("link", { name: "Download merged.pdf" }).evaluate(async (link) => {
        return [...new Uint8Array(await (await fetch(link.href)).arrayBuffer())];
      });
      if ((await PDFDocument.load(Uint8Array.from(rawPdf))).getPageCount() !== 2) throw new Error("Merged output should contain two pages.");
    }
    const endStart = now();
    await caption("");
    await c.endCard(site);
    await wait(Math.max(2400, ((extended ? 43 : 30.25) - seconds()) * 1000));
    clip(endStart, now());
    await c.stop();
    if (foreign.size) throw new Error("Browser attempted off-origin requests: " + [...foreign].join(", "));
    const cue = (time) => {
      let offset = 0;
      for (const { start, end, speed } of clips) {
        if (time < end) return offset + Math.max(0, time - start) / speed / 1000;
        offset += (end - start) / speed / 1000;
      }
      return offset;
    };
    captions = captions.map(({ text, time }) => ({ text, time: cue(time) }));
    const meta = { ...timeline, duration: seconds(), resultFrame: cue(resultFrame), backgroundEnd: cue(bgEnd),
      endCard: cue(endStart), accelerated, offline: tryOffline, foreignRequests: [...foreign], captions };
    console.log(name, JSON.stringify(meta));
    await encode(name, c.frames, clips, temp, square, meta);
    return meta;
  } catch (error) {
    await page.screenshot({ path: resolve(temp, name + "-error.png"), fullPage: true }).catch(() => undefined);
    throw error;
  } finally {
    await context.close();
  }
}

await mkdir(output, { recursive: true });
const listener = createServer();
await new Promise((done) => listener.listen(0, "127.0.0.1", done));
const { port } = listener.address();
await new Promise((done) => listener.close(done));
const origin = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  cwd: root, stdio: "inherit", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
});
let browser;
try {
  for (let attempt = 0; ; attempt++) {
    if (await fetch(origin).then((response) => response.ok, () => false)) break;
    if (attempt >= 120 || server.exitCode !== null) throw new Error("Production server did not start.");
    await wait(250);
  }
  browser = await chromium.launch({
    executablePath: process.env.MORPHKIT_BROWSER_PATH || undefined,
    args: ["--disable-background-networking", "--proxy-server=http://127.0.0.1:1", "--proxy-bypass-list=127.0.0.1;localhost"],
  });
  const wide = await take(browser, origin, "wide", false);
  const square = await take(browser, origin, "square", true);
  const repeat = extended ? undefined : await take(browser, origin, "repeat", false);
  await publish(output, temp, { wide, square, repeat, dark, site, extended, showcase });
} finally {
  await browser?.close();
  server.kill();
}
