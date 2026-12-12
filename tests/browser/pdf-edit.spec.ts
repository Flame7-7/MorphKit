import { expect, test } from "@playwright/test";
import { PDFDocument, degrees } from "pdf-lib";

test("edit PDF saves real text and ink across pages, including a rotated page", async ({ page }) => {
  const source = await PDFDocument.create();
  source.addPage([400,200]).drawText("Original", { x: 10, y: 170, size: 12 });
  source.addPage([200,400]).setRotation(degrees(90));
  await page.goto("/");
  await page.getByRole("textbox", { name: "Describe a task" }).fill("edit pdf");
  await page.getByLabel("Select files").setInputFiles({
    name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from(await source.save()),
  });
  const surface = page.locator(".pdf-scroll svg");
  await page.getByLabel("Annotation text").fill("Reviewed");
  await surface.click({ position: { x: 140, y: 130 } });
  await expect(surface.locator("text")).toHaveText("Reviewed");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(surface.locator("text")).toHaveCount(0);
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(surface.locator("text")).toHaveCount(0);
  await expect(surface).toBeVisible();
  await surface.scrollIntoViewIfNeeded();
  const box = (await surface.boundingBox())!;
  for (const [name,y] of [["Highlight",.25],["Draw",.65]] as const) {
    await page.getByRole("button", { name, exact: true }).click();
    await page.mouse.move(box.x + box.width * .2, box.y + box.height * y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * .6, box.y + box.height * (y+.1), { steps: 12 });
    await page.mouse.up();
  }
  await expect(page.getByText("3 edits", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save edited PDF" }).click();
  const link = page.getByRole("link", { name: "Download notes-edited.pdf" });
  await expect(link).toBeVisible();
  const result = await link.evaluate(async (a: HTMLAnchorElement) => {
    const url = new URL("/runtime/pdf/pdf.min.mjs", location.href).href;
    const lib = await import(url) as typeof import("pdfjs-dist");
    const task = lib.getDocument({ data: new Uint8Array(await (await fetch(a.href)).arrayBuffer()), isEvalSupported: false });
    try {
      const pdf = await task.promise;
      const first = await (await pdf.getPage(1)).getTextContent();
      const second = await pdf.getPage(2);
      const canvas = document.createElement("canvas");
      const viewport = second.getViewport({ scale: 1 });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await second.render({ canvas, viewport }).promise;
      const ctx = canvas.getContext("2d")!;
      return {
        text: first.items.map(item => "str" in item ? item.str : "").join(" "),
        yellow: ctx.getImageData(160,60,1,1).data[2],
        ink: ctx.getImageData(160,140,1,1).data[0],
      };
    } finally { await task.destroy(); }
  });
  expect(result.text).toContain("Original");
  expect(result.text).toContain("Reviewed");
  expect(result.yellow).toBeLessThan(200);
  expect(result.ink).toBeLessThan(150);
});
