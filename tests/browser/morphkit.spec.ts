import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";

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
  const command = page.getByRole("textbox", { name: "Describe a task" });
  const surface = page.getByRole("region", { name: "Command and tools" });
  await expect(command).toBeFocused();
  const idleWidth = await surface.evaluate((node: HTMLElement) => node.offsetWidth);
  await command.fill("Resize images to 24 pixels");
  await expect(surface.getByRole("heading", { name: "Resize images" })).toBeVisible();
  await expect(command).toBeFocused();
  await page.getByLabel("Select files").setInputFiles(await fixtureImage(page));
  await command.fill("Resize images to 24 pixels then");
  await expect(page.getByRole("button", { name: "Run tool" })).toBeDisabled();
  await command.fill("Resize images to 24 pixels then convert to WebP then compress to 65% then create a ZIP");
  await expect(surface.getByRole("heading", { name: "Your workflow" })).toBeVisible();
  await expect(command).toBeFocused();
  expect(await surface.evaluate((node: HTMLElement) => node.offsetWidth)).toBeGreaterThan(idleWidth);
  await expect(surface.getByText("source.png")).toBeVisible();
  await expect(page.getByLabel("Width in pixels")).toHaveValue("24");
  await expect(page.getByLabel("Quality (%)")).toHaveValue("65");
  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(page.getByRole("heading", { name: "Result" })).toBeVisible();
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
  const palette = page.getByRole("dialog", { name: "Tools" });
  const tools = page.getByRole("button", { name: "Tools", exact: true });
  await tools.click();
  await expect(palette).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(palette).toBeHidden();
  await page.keyboard.press("/");
  await expect(palette).toBeVisible();
  await palette.getByRole("searchbox", { name: "Search tools" }).fill("QR");
  await palette.getByRole("button", { name: /Generate QR code/ }).click();
  await page.getByLabel("Input text").fill("https://example.com/morphkit");
  await page.getByRole("button", { name: "Run tool" }).click();
  const qr = page.getByRole("img", { name: "morphkit-qr.png" });
  await expect(qr).toBeVisible();
  expect(await qr.evaluate((image: HTMLImageElement) => image.decode().then(() => image.naturalWidth))).toBeGreaterThan(200);

  await tools.click();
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
  await page.getByRole("button", { name: "Run workflow" }).click();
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

test("Jev opt-in posts only the command and falls back when the key is absent", async ({ page, request }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Local mode" }).click();
  await page.getByRole("checkbox", { name: "Use TypeSafe Jev" }).check();
  await page.keyboard.press("Escape");
  const requests: string[] = [];
  page.on("request", (request) => { if (request.url().endsWith("/api/intent")) requests.push(request.url()); });
  await page.getByRole("textbox", { name: "Describe a task" }).fill("Format JSON");
  await expect(page.getByRole("heading", { name: "Format JSON", exact: true })).toBeVisible();
  expect(requests).toEqual([]);
  const outgoing = page.waitForRequest("**/api/intent");
  await page.getByRole("button", { name: "Ask Jev" }).click();
  expect((await outgoing).postDataJSON()).toEqual({ prompt: "Format JSON" });
  await expect(page.getByText(/Jev is unavailable here/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Format JSON", exact: true })).toBeVisible();
  const forbidden = await request.post("/api/intent", {
    headers: { origin: "https://example.com" }, data: { prompt: "Format JSON" },
  });
  expect(forbidden.status()).toBe(403);
});

test("a narrow viewport can reload offline and run a workflow after an invalid input", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("textbox", { name: "Describe a task" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.waitForFunction(() => navigator.serviceWorker?.controller?.state === "activated");
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Format JSON", exact: true }).click();
  await page.getByLabel("Input text").fill("{invalid}");
  await page.getByRole("button", { name: "Run tool" }).click();
  await expect(page.getByRole("region", { name: "Workflow", exact: true }).getByRole("alert")).toContainText("Enter valid JSON");
  await page.getByRole("combobox", { name: "Choose a compatible step" }).selectOption("base64Encode");
  await page.getByRole("button", { name: "Add step" }).click();
  await page.getByLabel("Input text").fill('{"working":true}');
  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(page.getByLabel("Text result")).toHaveValue(Buffer.from('{\n  "working": true\n}').toString("base64"));
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
