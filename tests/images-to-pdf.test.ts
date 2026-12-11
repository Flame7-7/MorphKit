import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PDFDocument } from "pdf-lib";
import { runPdf } from "../src/lib/file-tools";

test("images to PDF embeds an 85 KB JPEG unchanged and preserves EXIF orientation", async () => {
  const bytes = readFileSync(new URL("./fixtures/oriented-portrait.jpg", import.meta.url));
  assert.ok(bytes.length > 83_000 && bytes.length < 88_000);
  const [file] = await runPdf({ tool: "imagesToPdf", options: {} }, [new File([new Uint8Array(bytes)], "photo.jpg", { type: "image/jpeg" })]);
  const output = Buffer.from(await file.arrayBuffer());
  assert.ok(output.length < 120_000, String(output.length));
  assert.notEqual(output.indexOf(bytes), -1, "the PDF contains the original compressed JPEG stream");
  const pdf = await PDFDocument.load(output);
  assert.deepEqual(pdf.getPage(0).getSize(), { width: 640, height: 960 });
});
