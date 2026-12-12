import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";

async function expectWorkflowResult(page: Page, output: Locator, timeout: number) {
  const error = page.getByRole("region", { name: "Workflow", exact: true }).getByRole("alert");
  await expect(output.or(error)).toBeVisible({ timeout });
  expect(await error.allTextContents()).toEqual([]);
}

test.beforeEach(async ({ page }, info) => {
  await page.addInitScript((simulateSuccess) => {
    window.Worker = new Proxy(window.Worker, {
      construct(target, args, constructor) {
        const options = args[1] as WorkerOptions | undefined;
        if (options?.name !== "morphkit-local-planner") return Reflect.construct(target, args, constructor);
        const channel = new EventTarget();
        return Object.assign(channel, {
          terminate() {},
          postMessage(message: { id?: number; prepare?: "download" | "cached" }) {
            if (message.id === undefined) return;
            if (message.prepare) document.body.dataset.plannerPrepare = message.prepare;
            queueMicrotask(() => channel.dispatchEvent(new MessageEvent("message", {
              data: simulateSuccess ?
                message.prepare ? { id: message.id, type: "ready" } :
                  { id: message.id, type: "result", plan: { steps: [{ tool: "imageResize", options: { width: 640 } }] } } :
                { id: message.id, type: "error", message: "WebGPU unavailable in this test.", unavailable: true },
            })));
          },
        });
      },
    });
  }, info.title.includes("local LLM stub"));
});

async function openTools(page: Page) {
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.focus();
  await expect(editor).toHaveAttribute("autocapitalize", "off");
  await expect(editor).toBeFocused();
  await editor.press("Escape");
  await editor.press("/");
  await expect(page.getByRole("searchbox", { name: "Search tools" })).toBeFocused();
}

async function showDebug(page: Page) {
  await openTools(page);
  await page.getByText("Local mode", { exact: true }).click();
  await page.getByLabel("Show planner source").check();
  await page.keyboard.press("Escape");
}

async function offerSmartMode(page: Page) {
  await openTools(page);
  await page.getByText("Local mode", { exact: true }).click();
  await page.getByRole("button", { name: "Set up experimental Smart mode" }).click();
}

test("image command morphs, processes a dropped image and downloads WebP without Run", async ({ page }) => {
  await page.goto("/");
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.fill("resize to 800px wide and convert to webp");
  const well = page.getByRole("button", { name: /Drop images here/ });
  await expect(well).toBeVisible();
  const fixture = await fixtureImage(page);
  await well.evaluate((target, encoded) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))], "photo.png", { type: "image/png" }));
    target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }));
  }, fixture.buffer.toString("base64"));
  await expect(page.getByRole("slider", { name: "Compare before and after" })).toBeVisible();
  const receipt = page.getByRole("region", { name: "Result" });
  await expect(receipt).toContainText(/PNG → WEBP · .* (?:B|KB)/);
  await expect(receipt).not.toContainText(/\+\d+%/);
  await expect(page.getByRole("button", { name: /^Run/ })).toHaveCount(0);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download photo.webp" }).click();
  expect((await download).suggestedFilename()).toBe("photo.webp");
});

test("calculator and UUID show live results, and a fragment stays idle", async ({ page }) => {
  await page.goto("/");
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.fill("remind me");
  await expect(page.locator(".morph-card")).toHaveAttribute("data-mode", "idle");
  await editor.fill("5 km to miles");
  await expect(page.getByRole("button", { name: /Copy result: 3\.10/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Run/ })).toHaveCount(0);
  await editor.fill("uuid");
  const value = page.getByRole("button", { name: /^Copy result: [0-9a-f-]{36}$/ });
  await expect(value).toBeVisible();
  const old = await value.textContent();
  await page.getByRole("button", { name: "Regenerate" }).click();
  await expect(value).not.toHaveText(old!);
});

test("an unmatched command offers three tools and opens the library", async ({ page }) => {
  await page.goto("/");
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.focus();
  await expect(editor).toHaveAttribute("autocapitalize", "off");
  await editor.fill("quokkaplumbus zorbtext");
  await editor.press("Enter");
  await expect(page.getByRole("option")).toHaveCount(3);
  await expect(page.getByText("No match. Closest tools are shown above.")).toBeVisible();
  await page.getByRole("button", { name: "Browse tools" }).click();
  await expect(page.getByRole("searchbox", { name: "Search tools" })).toBeVisible();
});

test("dropping a PDF reranks a vague resize command against its input kind", async ({ page }) => {
  await page.goto("/");
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.fill("make it smaller");
  const drop = page.getByRole("button", { name: /Drop images here/ });
  await expect(drop).toBeVisible();
  const pdf = await PDFDocument.create();
  pdf.addPage();
  await drop.evaluate((target, encoded) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0))], "source.pdf", { type: "application/pdf" }));
    target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
  }, Buffer.from(await pdf.save()).toString("base64"));
  await expect(page.locator(".morph-card")).toHaveAttribute("data-mode", "pdfs");
  await expect(page.getByRole("button", { name: /source\.pdf/ }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Run tool" })).toBeVisible();
});

test("an old planner reply cannot reopen the image card after an edit", async ({ page }) => {
  await page.addInitScript(() => {
    window.Worker = new Proxy(window.Worker, {
      construct(target, args, constructor) {
        if ((args[1] as WorkerOptions | undefined)?.name !== "morphkit-local-planner") return Reflect.construct(target, args, constructor);
        const channel = new EventTarget();
        return Object.assign(channel, {
          postMessage(message: { id?: number; prepare?: string }) {
            if (message.id === undefined) return;
            if (message.prepare) {
              queueMicrotask(() => channel.dispatchEvent(new MessageEvent("message", { data: { id: message.id, type: "ready" } })));
              return;
            }
            setTimeout(() => {
              channel.dispatchEvent(new MessageEvent("message", { data: {
                id: message.id, type: "result", plan: { steps: [{ tool: "imageResize", options: { width: 640 } }] },
              } }));
              document.body.setAttribute("data-late-plan-delivered", "true");
            }, 650);
            document.body.setAttribute("data-plan-started", "true");
          },
        });
      },
    });
  });
  await page.goto("/");
  await offerSmartMode(page);
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.fill("give these six hundred and forty pixels across, then zip it");
  await page.getByRole("button", { name: "Download", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-plan-started", "true");
  await editor.fill("remind me");
  await expect(page.locator("body")).toHaveAttribute("data-late-plan-delivered", "true");
  await expect(page.locator(".morph-card")).toHaveAttribute("data-mode", "idle");
});

test("reduced motion disables the bar's height transition", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const card = page.locator(".morph-card");
  await expect(card).toHaveCSS("transition-duration", "0s");
  await page.getByRole("textbox", { name: "Describe a task" }).fill("uuid");
  await expect(card).toHaveAttribute("data-mode", "none");
});

test("the 68px Inter command bar keeps results inside it and records tool use", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const card = page.locator(".morph-card");
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await expect(card.locator(".idle-sentence")).toHaveText("What do you want to do?");
  await expect(page.locator(".command-row")).toHaveCSS("height", "68px");
  await expect(editor).toHaveCSS("font-family", /^Inter/);
  await expect(editor).toHaveCSS("font-size", "20px");
  await expect(card.getByRole("button")).toHaveCount(2);
  await expect(card.getByRole("button", {name:"Open Studio"})).toBeEnabled();
  await expect(card.getByRole("button", { name: "Choose files" })).toBeEnabled();
  await expect(page.getByRole("link", { name: "MorphKit home" })).toBeVisible();
  await expect(page.locator(".workspace-header").getByRole("link", { name: "Buy me a coffee" })).toHaveAttribute("href", /^https:\/\/(www\.)?buymeacoffee\.com\//);
  const allTools = page.locator(".workspace-header").getByRole("button", { name: "All tools" });
  await allTools.click();
  await expect(page.getByRole("region", { name: "Tools", exact: true })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search tools" }).press("Escape");
  await editor.fill("sha256 of hello");
  await expect(card.getByRole("button", { name: /^Copy result: 2cf24dba/ })).toBeVisible();
  await expect(page.locator(".morph-card")).toHaveCount(1);
  await expect(card.getByRole("button", { name: /^Run/ })).toHaveCount(0);
  await editor.press("Escape");
  await page.reload();
  const shortcuts = page.getByRole("navigation", { name: "Most used tools" });
  await expect(shortcuts.getByRole("button").first()).toHaveText("Hash text");
  await shortcuts.getByRole("button", { name: "Hash text" }).click();
  await expect(page.getByRole("textbox", { name: "Input text" })).toBeVisible();
});

test("the local LLM stub handles language beyond the regex and marks its source", async ({ page }) => {
  await page.goto("/");
  await showDebug(page);
  await offerSmartMode(page);
  const command = page.getByRole("textbox", { name: "Describe a task" });
  await command.fill("Give this picture a horizontal extent of six hundred and forty pixels, then zip it");
  expect(await page.locator("body").getAttribute("data-planner-prepare")).toBeNull();
  await page.getByRole("button", { name: "Download", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-planner-prepare", "download");
  await expect(page.getByRole("button", { name: "Width in pixels", exact: true })).toHaveText(/640/);
  await expect(page.getByText("ai-local", { exact: true })).toBeVisible();
});

test("declining the model download persists and the local scoring parser stays live", async ({ page }) => {
  await page.goto("/");
  const command = page.getByRole("textbox", { name: "Describe a task" });
  await command.fill("Format JSON");
  await expect(page.getByRole("textbox", { name: "Input text" })).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute("data-planner-prepare");
  await expect(page.getByRole("button", { name: "Not now", exact: true })).toHaveCount(0);
  await offerSmartMode(page);
  await page.getByRole("button", { name: "Not now", exact: true }).click();
  await page.reload();
  await command.fill("how many words is this");
  await expect(page.getByRole("textbox", { name: "Input text" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Not now", exact: true })).toHaveCount(0);
  await expect(page.locator("body")).not.toHaveAttribute("data-planner-prepare");
});

test("the bundled sentence model initializes and embeds a clause in a real worker", async ({ page }) => {
  await page.addInitScript(() => {
    window.Worker = new Proxy(window.Worker, {
      construct(target, args, constructor) {
        const worker: Worker = Reflect.construct(target, args, constructor);
        if ((args[1] as WorkerOptions | undefined)?.name === "morphkit-semantic") {
          worker.addEventListener("message", ({ data }) => {
            if (data.error) document.body.dataset.searchReady = data.error;
            if (data.ready) {
              document.body.dataset.searchReady = "true";
              worker.postMessage({ id: -1, clauses: ["make the background transparent"] });
            }
            if (data.id === -1 && data.rows?.[0]?.length > 0) document.body.dataset.searchRanked = "true";
          });
        }
        return worker;
      },
    });
  });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-search-ready", "true", { timeout: 30_000 });
  await expect(page.locator("body")).toHaveAttribute("data-search-ranked", "true");
});

test("cancelling an in-progress model download terminates the worker", async ({ page }) => {
  await page.addInitScript(() => {
    window.Worker = new Proxy(window.Worker, {
      construct(target, args, constructor) {
        if ((args[1] as WorkerOptions | undefined)?.name !== "morphkit-local-planner") return Reflect.construct(target, args, constructor);
        const channel = new EventTarget();
        return Object.assign(channel, {
          terminate() { document.body.dataset.plannerTerminated = "true"; },
          postMessage(message: { id: number; prepare?: string }) {
            if (!message.prepare) return;
            queueMicrotask(() => channel.dispatchEvent(new MessageEvent("message", {
              data: { id: message.id, type: "progress", report: { progress: .42, text: "Downloading" } },
            })));
          },
        });
      },
    });
  });
  await page.goto("/");
  await offerSmartMode(page);
  await page.getByRole("textbox", { name: "Describe a task" }).fill("Format JSON");
  await page.getByRole("button", { name: "Download", exact: true }).click();
  await expect(page.getByText("Downloading browser model · 42%")).toBeVisible();
  await page.getByRole("button", { name: "Cancel download", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-planner-terminated", "true");
  await expect(page.getByRole("textbox", { name: "Input text" })).toBeVisible();
});

test("the command card changes from image controls to a text tool in place", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const card = page.locator(".morph-card");
  const editor = card.getByRole("textbox", { name: "Describe a task" });
  const initial = await card.boundingBox();
  await editor.fill("Resize photos to 800 px wide");
  await expect(card.getByRole("button", { name: /Drop images here/ })).toBeVisible();
  const width = card.getByRole("button", { name: "Width in pixels", exact: true });
  await width.focus();
  await width.press("ArrowRight");
  await expect(width).toHaveText("801 px");
  expect((await card.boundingBox())!.height).toBeGreaterThan(initial!.height + 80);
  const shell = await card.elementHandle();
  await editor.fill("Format JSON with 2 spaces");
  await expect(card.getByLabel("Input text")).toBeVisible();
  await expect(card.getByRole("button", { name: /Drop images here/ })).toHaveCount(0);
  expect(await shell!.evaluate((element) => element.isConnected)).toBe(true);
});

test("barcode generates local Code 128 and EAN-13 PNGs and rejects an invalid check digit", async ({ page }) => {
  await page.goto("/t/barcode");
  const input = page.getByRole("textbox", { name: "Input text" });
  await input.fill("Local-128");
  const code = page.getByRole("link", { name: "Download code128.png" });
  await expect(code).toBeVisible();
  const image = page.getByRole("img", { name: "code128.png" });
  expect(await image.evaluate(async (node: HTMLImageElement) => {
    await node.decode();
    const canvas = new OffscreenCanvas(node.naturalWidth, node.naturalHeight);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No canvas");
    ctx.drawImage(node, 0, 0);
    const pixels = ctx.getImageData(0, 36, canvas.width, 1).data;
    return pixels.filter((byte, index) => index % 4 === 0 && byte === 0).length;
  })).toBeGreaterThan(20);
  await page.getByRole("group", { name: "Format", exact: true }).getByRole("button", { name: "EAN-13" }).click();
  await input.fill("4006381333932");
  await expect(page.getByRole("alert").filter({ hasText: "check digit is invalid" })).toBeVisible();
  await input.fill("4006381333931");
  await expect(page.getByRole("link", { name: "Download ean13.png" })).toBeVisible();
});

test("AVIF is offered only when the actual browser canvas can export it", async ({ page }) => {
  await page.goto("/t/imageConvert");
  await page.getByRole("textbox", { name: "Describe a task" }).focus();
  const group = page.getByRole("group", { name: "Format", exact: true });
  await expect(group.getByRole("button", { name: "PNG", exact: true })).toBeVisible();
  const supported = await page.evaluate(async () => {
    if (typeof OffscreenCanvas === "undefined") return document.createElement("canvas").toDataURL("image/avif").startsWith("data:image/avif");
    const canvas = new OffscreenCanvas(1, 1);
    if (!canvas.getContext("2d")) return false;
    const blob = await canvas.convertToBlob({ type: "image/avif" }).catch(() => undefined);
    return blob?.type === "image/avif";
  });
  const avif = group.getByRole("button", { name: "AVIF", exact: true });
  if (supported) {
    await avif.click();
    await page.getByLabel("Select files").setInputFiles(await fixtureImage(page));
    await expect(page.getByRole("link", { name: "Download source.avif" })).toBeVisible();
  } else await expect(avif).toHaveCount(0);
});

test("legacy JPEG and WebP workspaces redirect to the shared image converter", async ({ page }) => {
  for (const [id, format] of [["imageJpeg", "JPEG"], ["imageWebp", "WebP"]]) {
    await page.goto("/t/" + id);
    await expect(page).toHaveURL(/\/t\/imageConvert\?q=/);
    await expect(page.getByRole("group", { name: "Format", exact: true }).getByRole("button", { name: format, exact: true }))
      .toHaveAttribute("aria-pressed", "true");
  }
});

test("PDF redaction rasterizes the matched page and keeps unaffected text selectable", async ({ page }) => {
  const pdf = await PDFDocument.create();
  pdf.addPage([260, 150]).drawText("secret phrase", { x: 26, y: 88, size: 20 });
  pdf.addPage([260, 150]).drawText("keep this text", { x: 26, y: 88, size: 20 });
  await page.goto("/t/pdfRedactText");
  await page.getByRole("textbox", { name: "Describe a task" }).focus();
  await expect(page.getByText(/Affected pages are rasterized/)).toBeVisible();
  await page.getByRole("button", { name: "Text to redact", exact: true }).click();
  const target = page.getByRole("textbox", { name: "Text to redact", exact: true });
  await target.fill("secret phrase");
  await target.press("Enter");
  await page.getByLabel("Select files").setInputFiles({
    name: "example.pdf", mimeType: "application/pdf", buffer: Buffer.from(await pdf.save()),
  });
  await page.getByRole("button", { name: "Run tool" }).click();
  const link = page.getByRole("link", { name: "Download example-redacted.pdf" });
  await expect(link).toBeVisible();
  const result = await link.evaluate(async (anchor: HTMLAnchorElement) => {
    const moduleUrl = new URL("/runtime/pdf/pdf.min.mjs", location.href).href;
    const viewer = await import(moduleUrl) as typeof import("pdfjs-dist");
    viewer.GlobalWorkerOptions.workerSrc = "/runtime/pdf/pdf.worker.min.mjs";
    const data = new Uint8Array(await (await fetch(anchor.href)).arrayBuffer());
    const opened = viewer.getDocument({ data, isEvalSupported: false, standardFontDataUrl: "/runtime/pdf/standard_fonts/" });
    try {
      const pdf = await opened.promise;
      const first = await pdf.getPage(1);
      const second = await pdf.getPage(2);
      const view = first.getViewport({ scale: 1 });
      const canvas = document.createElement("canvas");
      canvas.width = view.width;
      canvas.height = view.height;
      await first.render({ canvas, viewport: view }).promise;
      return {
        removed: (await first.getTextContent()).items.length,
        retained: (await second.getTextContent()).items.map((item) => "str" in item ? item.str : "").join(""),
        mask: [...(canvas.getContext("2d")?.getImageData(42, 58, 1, 1).data ?? [])],
      };
    } finally { await opened.destroy(); }
  });
  expect(result).toEqual({ removed: 0, retained: "keep this text", mask: [0, 0, 0, 255] });
});

async function fixtureImage(page: Page) {
  const encoded = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 40;
    canvas.height = 20;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#bf321b";
    context.fillRect(0, 0, 40, 20);
    return canvas.toDataURL().split(",")[1];
  });
  return { name: "source.png", mimeType: "image/png", buffer: Buffer.from(encoded, "base64") };
}

test("desktop command morphs into a working image pipeline and downloads a real ZIP", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", (request) => { if (request.method() === "POST") posts.push(request.url()); });
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await showDebug(page);
  await page.keyboard.press("Control+k");
  const command = page.getByRole("textbox", { name: "Describe a task" });
  const surface = page.getByRole("region", { name: "Command and tools" });
  await expect(command).toBeFocused();
  const idleWidth = await surface.evaluate((node: HTMLElement) => node.offsetWidth);
  await command.fill("Resize images to 24 pixels");
  await expect(surface.getByRole("button", { name: "Width in pixels", exact: true })).toHaveText("24 px");
  await expect(command).toBeFocused();
  await page.getByLabel("Select files").setInputFiles(await fixtureImage(page));
  await command.fill("Resize images to 24 pixels then");
  await expect(page.getByRole("region", { name: "Workflow", exact: true })).toHaveCount(0);
  await command.fill("Resize images to 24 pixels then convert to WebP then compress to 65% then create a ZIP");
  await expect(surface.getByRole("list", { name: "Workflow steps" })).toBeVisible();
  await expect(command).toBeFocused();
  expect(await surface.evaluate((node: HTMLElement) => node.offsetWidth)).toBe(idleWidth);
  await expect(surface.getByRole("button", { name: "source.png", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Width in pixels", exact: true })).toHaveText("24 px");
  await page.getByRole("button", { name: "Compress images", exact: true }).click();
  await expect(page.getByRole("button", { name: "Quality (%)", exact: true })).toHaveText("65%");
  await expect(page.getByText("regex", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Result", exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: /morphkit.zip/ }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("morphkit.zip");
  const entries = unzipSync(await readFile((await file.path())!));
  expect(Object.keys(entries)).toEqual(["source.webp"]);
  const payload = Buffer.from(entries["source.webp"]);
  expect(payload.subarray(8, 12).toString()).toBe("WEBP");
  const dimensions = await page.evaluate(async (value) => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(value), (byte) => byte.charCodeAt(0))]));
    return [image.width, image.height];
  }, payload.toString("base64"));
  expect(dimensions).toEqual([24, 12]);
  expect(posts).toEqual([]);
});

test("PDF and QR workspaces generate valid local files", async ({ page }) => {
  await page.goto("/");
  const palette = page.getByRole("region", { name: "Tools", exact: true });
  await openTools(page);
  await expect(palette).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(palette).toBeHidden();
  await page.keyboard.press("/");
  await expect(palette).toBeVisible();
  await palette.getByRole("searchbox", { name: "Search tools" }).fill("QR");
  await palette.getByRole("button", { name: /Generate QR code/ }).click();
  await page.getByLabel("Input text").fill("https://example.com/morphkit");
  const qr = page.getByRole("img", { name: "morphkit-qr.png" });
  await expect(qr).toBeVisible();
  expect(await qr.evaluate((image: HTMLImageElement) => image.decode().then(() => image.naturalWidth))).toBeGreaterThan(200);

  await openTools(page);
  await palette.getByRole("button", { name: "PDF", exact: true }).click();
  await palette.getByRole("button", { name: /Images to PDF/ }).click();
  await page.getByLabel("Select files").setInputFiles(await fixtureImage(page));
  await page.getByRole("button", { name: "Run tool" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: /images.pdf/ }).click();
  const file = await download;
  const pdf = await PDFDocument.load(await readFile((await file.path())!));
  expect(pdf.getPage(0).getSize()).toEqual({ width: 40, height: 20 });
});

test("image rotation and grayscale preserve the expected dimensions and pixel values", async ({ page }) => {
  await page.goto("/");
  const command = page.getByRole("textbox", { name: "Describe a task" });
  await command.fill("Rotate image 90 degrees then make it grayscale");
  await command.press("Enter");
  await page.getByLabel("Select files").setInputFiles(await fixtureImage(page));
  const preview = page.getByRole("img", { name: "source.png" });
  await expect(preview).toBeVisible();
  const output = await preview.evaluate(async (image: HTMLImageElement) => {
    await image.decode();
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    return [image.naturalWidth, image.naturalHeight, ...context.getImageData(5, 5, 1, 1).data];
  });
  expect(output.slice(0, 2)).toEqual([20, 40]);
  expect(output.slice(2)).toEqual([78, 78, 78, 255]);
});

test("an image filter chain keeps rounded transparency inside the ZIP", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Describe a task" })
    .fill("Sepia, round corners into a circle, add watermark 'MorphKit', zip it");
  await page.getByLabel("Select files").setInputFiles(await fixtureImage(page));
  const pending = page.waitForEvent("download");
  await page.getByRole("link", { name: /morphkit.zip/ }).click();
  const result = await pending;
  const entries = unzipSync(await readFile((await result.path())!));
  expect(Object.keys(entries)).toEqual(["source.png"]);
  const encoded = Buffer.from(entries["source.png"]).toString("base64");
  const output = await page.evaluate(async (value) => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(value), (byte) => byte.charCodeAt(0))]));
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not open the test canvas.");
    context.drawImage(image, 0, 0);
    return [image.width, image.height, context.getImageData(0, 0, 1, 1).data[3],
      ...context.getImageData(10, 8, 1, 1).data];
  }, encoded);
  expect(output).toEqual([20, 20, 0, 119, 105, 82, 255]);
});

test("Jev without a key falls back without posting the command", async ({ page, request }) => {
  await page.goto("/");
  await openTools(page);
  await page.getByText("Local mode", { exact: true }).click();
  await page.getByRole("checkbox", { name: "Use TypeSafe Jev" }).check();
  await page.keyboard.press("Escape");
  const requests: string[] = [];
  page.on("request", (request) => { if (request.url().endsWith("/api/intent")) requests.push(request.method()); });
  await page.getByRole("textbox", { name: "Describe a task" }).fill("Format JSON");
  await expect(page.getByLabel("Input text")).toBeVisible();
  expect(requests).toEqual([]);
  await page.getByRole("button", { name: "Ask Jev" }).click();
  await expect(page.getByText(/Jev is unavailable here/)).toBeVisible();
  expect(requests).toEqual(["GET"]);
  await expect(page.getByLabel("Input text")).toBeVisible();
  const forbidden = await request.post("/api/intent", {
    headers: { origin: "https://example.com" }, data: { prompt: "Format JSON" },
  });
  expect(forbidden.status()).toBe(403);
});

test("explicitly enabled and configured Jev receives only the command after local AI fails", async ({ page }) => {
  let submitted: unknown;
  await page.route("**/api/intent", async (route) => {
    if (route.request().method() === "GET") { await route.fulfill({ json: { configured: true } }); return; }
    submitted = route.request().postDataJSON();
    await route.fulfill({ json: { source: "jev", plan: { steps: [{ tool: "jsonFormat", options: { indent: 4 } }] } } });
  });
  await page.goto("/");
  await openTools(page);
  await page.getByText("Local mode", { exact: true }).click();
  await page.getByLabel("Show planner source").check();
  await page.getByRole("checkbox", { name: "Use TypeSafe Jev" }).check();
  await page.keyboard.press("Escape");
  await page.getByRole("textbox", { name: "Describe a task" }).fill("Format JSON");
  await expect(page.getByLabel("Input text")).toBeVisible();
  expect(submitted).toBeUndefined();
  await page.getByRole("button", { name: "Ask Jev" }).click();
  await expect(page.getByText("jev", { exact: true })).toBeVisible();
  expect(submitted).toEqual({ prompt: "Format JSON" });
});

test("background removal runs the real local model on a fixture and makes a transparent PNG", async ({ page, request }) => {
  const fixture = await request.get("/demo/portrait.webp");
  expect(fixture.ok()).toBeTruthy();
  await page.goto("/");
  await page.getByRole("textbox", { name: "Describe a task" }).fill("Remove the background");
  await page.getByLabel("Select files").setInputFiles({ name: "portrait.webp", mimeType: "image/webp", buffer: await fixture.body() });
  await page.getByRole("button", { name: "Run tool" }).click();
  const result = page.getByRole("img", { name: "portrait-cutout.png", exact: true });
  await expectWorkflowResult(page, result, 30_000);
  const alpha = await result.evaluate(async (image: HTMLImageElement) => {
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    return [context.getImageData(3, 3, 1, 1).data[3],
      context.getImageData(canvas.width * .5, canvas.height * .55, 1, 1).data[3]];
  });
  expect(alpha[0]).toBeLessThan(120);
  expect(alpha[1]).toBeGreaterThan(180);
});

test("the sample portrait command creates a ZIP and ends on the comparison", async ({ page, request }) => {
  const external: string[] = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith("http://127.0.0.1:")) external.push(request.url());
  });
  await page.goto("/");
  const command = page.getByRole("textbox", { name: "Describe a task" });
  const fixture = await request.get("/demo/portrait.webp");
  await command.fill("Remove the background, crop to a square, compress to 200KB, then zip it");
  await page.getByLabel("Select files").setInputFiles({ name: "portrait.webp", mimeType: "image/webp", buffer: await fixture.body() });
  await command.press("Enter");
  await expectWorkflowResult(page, page.getByRole("link", { name: /morphkit.zip/ }), 25_000);
  await expect(page.getByText(/^Done · /)).toHaveCount(4);
  await expect(page.locator(".compare-after")).toHaveCSS("background-image", /conic-gradient/);
  const compare = page.getByRole("slider", { name: "Compare before and after" });
  await expect(compare).toBeVisible();
  await compare.fill("34");
  await expect(compare).toHaveValue("34");
  expect(external).toEqual([]);
});

test("face blurring uses the bundled detector on the portrait fixture", async ({ page, request }) => {
  const fixture = await request.get("/demo/portrait.webp");
  await page.goto("/");
  await page.getByRole("textbox", { name: "Describe a task" }).fill("Blur faces");
  await page.getByLabel("Select files").setInputFiles({ name: "portrait.webp", mimeType: "image/webp", buffer: await fixture.body() });
  await page.getByRole("button", { name: "Run tool" }).click();
  await expectWorkflowResult(page, page.getByRole("img", { name: "portrait-blurred.png", exact: true }), 20_000);
});

test("PDF text extraction and image OCR feed the text panel", async ({ page }) => {
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("MorphKit reads this page.", { x: 40, y: 500, size: 24 });
  await page.goto("/");
  const command = page.getByRole("textbox", { name: "Describe a task" });
  await command.fill("Extract text from PDF then count words");
  await page.getByLabel("Select files").setInputFiles({ name: "example.pdf", mimeType: "application/pdf", buffer: Buffer.from(await pdf.save()) });
  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(page.getByLabel("Text result")).toHaveValue(/Words: 4/);

  const encoded = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 200;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, 800, 200);
    context.fillStyle = "#000";
    context.font = "64px Arial";
    context.fillText("LOCAL OCR", 45, 125);
    return canvas.toDataURL().split(",")[1];
  });
  await page.getByRole("textbox", { name: "Describe a task" }).press("Escape");
  await command.fill("OCR this image");
  await page.getByLabel("Select files").setInputFiles({ name: "text.png", mimeType: "image/png", buffer: Buffer.from(encoded, "base64") });
  await page.getByRole("button", { name: "Run tool" }).click();
  await expectWorkflowResult(page, page.getByLabel("Text result"), 20_000);
  await expect(page.getByLabel("Text result")).toHaveValue(/LOCAL OCR/i);
});

test("the single-thread media runtime converts a real video to GIF", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Describe a task" }).fill("Convert video to GIF");
  await page.getByLabel("Select files").setInputFiles("tests/browser/fixtures/tones.webm");
  await page.getByRole("button", { name: "Run tool" }).click();
  await expectWorkflowResult(page, page.getByRole("img", { name: "Animated GIF preview" }), 26_000);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: /tones-morphkit.gif/ }).click();
  const gif = await download;
  expect((await readFile((await gif.path())!)).subarray(0, 3).toString()).toBe("GIF");
});

test("video thumbnails and the extracted audio waveform use real media", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Describe a task" }).fill("Compress video then trim from 0 to 1 then extract audio as WAV");
  await page.getByLabel("Select files").setInputFiles("tests/browser/fixtures/tones.webm");
  await expect(page.getByRole("img", { name: "Frame 6" })).toBeVisible();
  await page.getByRole("button", { name: "Run workflow" }).click();
  await expectWorkflowResult(page, page.getByRole("img", { name: "Audio waveform" }), 28_000);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: /\.wav/ }).click();
  const wav = await download;
  const header = (await readFile((await wav.path())!)).subarray(0, 12).toString();
  expect(header.slice(0, 4)).toBe("RIFF");
  expect(header.slice(8)).toBe("WAVE");
});

test("a narrow viewport can reload offline and run a workflow after an invalid input", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("textbox", { name: "Describe a task" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.waitForFunction(() => navigator.serviceWorker?.controller?.state === "activated");
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("textbox", { name: "Describe a task" }).fill("Format JSON");
  await page.getByLabel("Input text").fill("{invalid}");
  await expect(page.getByRole("region", { name: "Workflow", exact: true }).getByRole("alert")).toContainText("Enter valid JSON");
  await page.getByRole("textbox", { name: "Describe a task" }).fill("Format JSON, then Base64 encode");
  await page.getByLabel("Input text").fill('{"working":true}');
  await expect(page.getByLabel("Text result")).toHaveValue(Buffer.from('{\n  "working": true\n}').toString("base64"));
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("at 360px the light theme, suggestions and tool palette work from the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  const command = page.getByRole("textbox", { name: "Describe a task" });
  const suggestions = page.getByRole("listbox", { name: "Command suggestions" });
  await expect(page.getByText("What do you want to do?", { exact: true })).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(250, 250, 250)");
  await expect(command).toHaveCSS("font-size", "17px");
  await expect(page.getByRole("link", { name: "Buy me a coffee" })).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body, "::before").animationName)).toBe("none");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  expect(await page.locator(".home-discovery").evaluate((element) => element.getBoundingClientRect().top)).toBeGreaterThanOrEqual(800);

  await command.fill("pixlate");
  await expect(suggestions.getByRole("option", { name: /Pixelate image/ })).toBeVisible();
  const selected = suggestions.getByRole("option", { selected: true });
  await expect(selected).toContainText("Pixelate image");
  await command.press("ArrowDown");
  await expect(selected).not.toContainText("Pixelate image");
  await command.press("ArrowUp");
  await expect(selected).toContainText("Pixelate image");
  expect(await suggestions.getByRole("option").count()).toBeLessThanOrEqual(6);
  await command.press("Escape");
  await expect(suggestions).toBeHidden();
  await expect(command).toBeEmpty();
  await command.fill("pixlate image");
  await expect(suggestions.getByRole("option", { selected: true })).toContainText("Pixelate");
  await command.press("Enter");
  await expect(command).toBeFocused();
  await expect(command).toContainText("Pixelate");
  await expect(page.getByRole("heading", { level: 1 })).toBeHidden();

  await openTools(page);
  const palette = page.getByRole("region", { name: "Tools", exact: true });
  const search = palette.getByRole("searchbox");
  await expect(search).toBeFocused();
  await search.fill("CSV");
  await search.press("ArrowDown");
  const csv = palette.getByRole("button", { name: /CSV to JSON/i });
  await expect(csv).toBeFocused();
  await csv.press("Enter");
  await expect(page.getByLabel("Input text")).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test("image results offer a draggable comparison and a ZIP of all transformed files", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(32, 33, 36)");
  await page.getByRole("textbox", { name: "Describe a task" }).fill("Invert colors");
  const original = await fixtureImage(page);
  await page.getByLabel("Select files").setInputFiles([original, { ...original, name: "other.png" }]);
  const slider = page.getByRole("slider", { name: "Compare before and after" });
  await expect(slider).toBeVisible();
  await expect(page.getByText("Files processed on this device: 2", { exact: true })).toBeAttached();
  await slider.focus();
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("57");
  const box = await slider.boundingBox();
  if (!box) throw new Error("The comparison slider has no bounds.");
  await slider.scrollIntoViewIfNeeded();
  await slider.click({ position: { x: Math.round(box.width * .73), y: Math.round(box.height / 2) } });
  expect(Number(await slider.inputValue())).toBeGreaterThan(67);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download all (ZIP)" }).click();
  const file = await download;
  expect(Object.keys(unzipSync(await readFile((await file.path())!)))).toEqual(["source.png", "other.png"]);
});

test("a query deep link preloads and runs a calculator", async ({ page }) => {
  await page.goto("/?q=Expression%20calculator");
  await expect(page.getByLabel("Input text")).toBeVisible();
  await page.getByLabel("Input text").fill("(2 + 3) ^ 2");
  await expect(page.getByRole("button", { name: "Copy result: 25" })).toBeVisible();

});

test("dedicated pages publish metadata and accept a pasted text pair", async ({ page, request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(await sitemap.text()).toContain("/t/textDiff");
  await page.goto("/t/textDiff");
  await expect(page).toHaveTitle("Text diff | MorphKit");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Text diff | MorphKit");
  await page.getByLabel("First input").fill("same\nold\n---\nsame\nnew");
  await expect(page.getByLabel("Second input")).toHaveValue("same\nnew");
  await expect(page.getByLabel("Text result")).toHaveValue("  same\n- old\n+ new");
});

test("a favorite remains pinned and recently opened tools survive a reload", async ({ page }) => {
  await page.goto("/");
  const palette = page.getByRole("region", { name: "Tools", exact: true });
  await openTools(page);
  const search = palette.getByRole("searchbox");
  await search.fill("CSV to JSON");
  const csv = palette.getByRole("listitem").filter({ hasText: "CSV to JSON" });
  await csv.getByRole("button", { name: "Favorite" }).click();
  await search.fill("Pixelate image");
  await palette.getByRole("button", { name: "Pixelate image", exact: true }).click();
  await page.reload();
  await openTools(page);
  await expect(palette.getByRole("region", { name: "Favorites" }).getByRole("button", { name: "CSV to JSON" })).toBeVisible();
  await expect(palette.getByRole("region", { name: "Recent tools" }).getByRole("button", { name: "Pixelate image" })).toBeVisible();
});

test("the new ICO and image GIF tools encode real downloadable bytes", async ({ page }) => {
  await page.goto("/t/imageIco");
  const fixture = await fixtureImage(page);
  await page.getByLabel("Select files").setInputFiles(fixture);
  let pending = page.waitForEvent("download");
  await page.getByRole("link", { name: /source.ico/ }).click();
  const icon = await readFile((await (await pending).path())!);
  expect([...icon.subarray(0, 6)]).toEqual([0, 0, 1, 0, 1, 0]);
  expect(icon.subarray(23, 26).toString()).toBe("PNG");

  await page.goto("/t/imageGif");
  await page.getByLabel("Select files").setInputFiles([fixture, { ...fixture, name: "other.png" }]);
  pending = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download source.gif" }).click();
  const gif = await readFile((await (await pending).path())!);
  expect(gif.subarray(0, 6).toString()).toBe("GIF89a");
});

test("PDF raster tools export a PNG and an image-only PDF", async ({ page }) => {
  const pdf = await PDFDocument.create();
  pdf.addPage([270, 180]).drawText("Raster fixture", { x: 20, y: 90, size: 22 });
  const file = { name: "raster.pdf", mimeType: "application/pdf", buffer: Buffer.from(await pdf.save()) };
  await page.goto("/t/pdfToImages");
  await page.getByLabel("Select files").setInputFiles(file);
  await page.getByRole("button", { name: "Run tool" }).click();
  const rendered = page.getByRole("img", { name: "raster-page-1.png", exact: true });
  await expectWorkflowResult(page, rendered, 12_000);

  await page.goto("/t/pdfCompress");
  await page.getByLabel("Select files").setInputFiles(file);
  await page.getByRole("button", { name: "Run tool" }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("link", { name: /raster-rasterized.pdf/ }).click({ timeout: 15_000 });
  const compressed = await PDFDocument.load(await readFile((await (await pending).path())!));
  expect(compressed.getPages().map((page) => page.getSize())).toEqual([{ width: 270, height: 180 }]);
});

test("video frames use the local media engine and produce PNG files", async ({ page }) => {
  await page.goto("/t/videoFrames");
  await page.getByLabel("Select files").setInputFiles("tests/browser/fixtures/tones.webm");
  await page.getByRole("button", { name: "Run tool" }).click();
  const frame = page.getByRole("img", { name: "tones-frame-1.png", exact: true });
  await expectWorkflowResult(page, frame, 26_000);
  expect(await frame.evaluate((image: HTMLImageElement) => image.decode().then(() => image.naturalWidth))).toBeGreaterThan(1);
});

test("resize parameters are inline, scrubbable, editable and applied on Enter", async ({ page }) => {
  await page.goto("/");
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.fill("Resize photos to 80 px wide, then convert to WebP");
  const width = page.getByRole("button", { name: "Width in pixels" });
  await expect(width).toHaveText("80 px");
  await width.hover();
  const rect = await width.boundingBox();
  if (!rect) throw new Error("The inline width token has no bounds.");
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y, { steps: 4 });
  await page.mouse.up();
  await expect(width).toHaveText("90 px");
  await width.focus();
  await width.press("ArrowUp");
  await expect(width).toHaveText("91 px");
  await editor.press("Control+z");
  await expect(width).toHaveText("90 px");
  await editor.press("Control+Shift+z");
  await expect(width).toHaveText("91 px");
  await width.click();
  const number = page.getByRole("spinbutton", { name: "Width in pixels" });
  await number.fill("72");
  await number.press("Enter");
  await expect(width).toHaveText("72 px");
  await page.getByRole("button", { name: "Convert images", exact: true }).click();
  await page.getByRole("button", { name: "PNG", exact: true }).click();
  await page.getByLabel("Select files").setInputFiles(await fixtureImage(page));
  await expect(editor.getByRole("button", { name: "source.png" })).toBeVisible();
  const receipt = page.getByRole("region", { name: "Result" });
  await expect(receipt).toContainText(/never left this device/i);
  const image = receipt.getByRole("img", { name: "source.png" });
  expect(await image.evaluate(async (node: HTMLImageElement) => { await node.decode(); return node.naturalWidth; })).toBe(72);
});

test("dropping a photo outside the editor proposes a sentence and fills its slot", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const fixture = await fixtureImage(page);
  await page.locator(".workbench").evaluate((target, encoded) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0))],
      "dropped.png", { type: "image/png" }));
    target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
  }, fixture.buffer.toString("base64"));
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await expect(editor).toContainText("Resize, convert or remove background?");
  await page.getByRole("option", { name: /^Convert images/ }).getByRole("button").click();
  await expect(editor.getByRole("button", { name: "dropped.png" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Download dropped.webp" })).toBeVisible();
});

test("plain-text paste, undo and redo preserve the command and its caret", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.focus();
  await expect(editor).toHaveAttribute("autocapitalize", "off");
  await expect(editor).toBeFocused();
  await expect(page.locator(".idle-sentence")).toHaveText("What do you want to do?");
  await editor.fill("Format JSON");
  await expect(page.locator(".idle-sentence")).toBeHidden();
  await editor.press("End");
  await editor.evaluate((node) => {
    const clipboard = new DataTransfer();
    clipboard.setData("text/plain", " with 4\nspaces");
    clipboard.setData("text/html", "<i> with 4 spaces</i>");
    node.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: clipboard }));
  });
  await expect(editor).toContainText("with 4 spaces");
  await expect(editor.locator("i")).toHaveCount(0);
  await editor.press("Control+z");
  await expect(editor).toHaveText("Format JSON");
  await editor.press("Control+Shift+z");
  await expect(editor).toContainText("with 4 spaces");
});

test("IME composition can replace a selection and continue typing", async ({ page }) => {
  await page.goto("/");
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.click();
  await expect(editor).toHaveAttribute("aria-placeholder", "What do you want to do?");
  await expect(editor).toBeFocused();
  await editor.fill("Format JSON with 2 spaces");
  await expect(page.getByRole("button", { name: "Spaces per indent" })).toBeVisible();
  await editor.press("Control+a");
  const session = await page.context().newCDPSession(page);
  await session.send("Input.imeSetComposition", { text: "にほん", selectionStart: 3, selectionEnd: 3 });
  await session.send("Input.insertText", { text: "日本" });
  await expect(editor).toHaveText("日本");
  await editor.pressSequentially(" PDF");
  await expect(editor).toHaveText("日本 PDF");
});

test("quoted text parameters can be edited and used without a model", async ({ page }) => {
  await page.goto("/");
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.fill("Find and replace 'draft' with 'final' in text");
  const replacement = page.getByRole("button", { name: "Replace with" });
  await expect(page.getByRole("button", { name: "Find", exact: true })).toHaveText("draft");
  await expect(replacement).toHaveText("final");
  await replacement.click();
  const value = page.getByRole("textbox", { name: "Replace with" });
  await value.fill("published");
  await value.press("Enter");
  await expect(replacement).toHaveText("published");
  await page.getByRole("textbox", { name: "Input text", exact: true }).fill("The draft is ready.");
  await expect(page.getByRole("textbox", { name: "Text result" })).toHaveValue("The published is ready.");
});
