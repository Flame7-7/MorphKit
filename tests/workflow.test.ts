import assert from "node:assert/strict";
import { test } from "node:test";
import { unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { classifyLocal, examples, stepFromClause } from "../src/lib/intent";
import { runWorkflow } from "../src/lib/runner";
import { parsePages, parsePlan } from "../src/lib/workflow";

test("regex recognizes percentage resizing, OCR, portrait tools and video options", () => {
  for (const prompt of ["resize to 50%", "make it half the size"]) {
    assert.equal(classifyLocal(prompt).steps[0].options.percent, 50);
    assert.equal(classifyLocal(prompt).steps[0].options.axis, "percent");
  }
  assert.equal(classifyLocal("800px wide").steps[0].options.width, 800);
  assert.equal(classifyLocal("make it smaller").steps[0].tool, "imageCompress");
  assert.equal(classifyLocal("extract text from pdf then count words").steps[0].tool, "pdfText");
  assert.equal(classifyLocal("crop to square").steps[0].options.aspect, "1:1");
  assert.equal(classifyLocal("blur faces").steps[0].tool, "imageBlurFaces");
  assert.equal(classifyLocal("compress to 200KB").steps[0].options.targetKB, 200);
  const clip = classifyLocal("trim video from 2s to 6s then extract audio as wav then zip it");
  assert.deepEqual(clip.steps.map((step) => step.tool), ["videoTrim", "videoAudio", "zipFiles"]);
  assert.deepEqual(clip.steps[0].options, { start: 2, end: 6 });
  assert.throws(() => classifyLocal("trim video from 6s to 2s"), /end of the clip/);
});

test("local planner preserves workflow order and settings", () => {
  assert.deepEqual(classifyLocal(examples[0].prompt).steps, [
    { tool: "imageResize", options: { width: 1080, axis: "height" } },
    { tool: "imageConvert", options: { format: "webp" } },
    { tool: "imageCompress", options: { quality: 75 } },
    { tool: "zipFiles", options: {} },
  ]);
  assert.deepEqual(classifyLocal(examples[1].prompt).steps.map((step) => step.tool), ["pdfMerge", "pdfRotate"]);
  assert.deepEqual(classifyLocal("Convert PNG and JPEG to WebP and compress it").steps.map((step) => step.tool),
    ["imageConvert", "imageCompress"]);
  assert.equal(classifyLocal("Rotate a PDF 90 degrees counterclockwise").steps[0].options.rotation, "270");
  assert.equal(classifyLocal("Extract PDF pages 1–3, 5").steps[0].options.pages, "1–3, 5");
  assert.equal(stepFromClause("imageConvert", "Convert a JPEG to PNG").options.format, "png");
});

test("planner rejects invalid, incompatible and partly unsupported requests", () => {
  assert.throws(() => classifyLocal("Format JSON then frobnicate it"), /couldn’t match/i);
  assert.throws(() => classifyLocal("Format JSON then merge PDFs"), /needs PDFs/);
  assert.throws(() => classifyLocal("Resize images to 9000 pixels"), /8192/);
  assert.throws(() => classifyLocal("Resize images to 1920x1080"), /one target width or height/);
  assert.equal(classifyLocal("Compress PDF").steps[0].tool, "pdfCompress");
  assert.throws(() => classifyLocal("Extract PDF pages"), /specify the PDF pages/i);
  assert.throws(() => classifyLocal("resize and ".repeat(7) + "convert to WebP"), /six steps/);
  assert.throws(() => parsePlan({ steps: [{ tool: "unknown" }] }), /supported steps/);
  assert.throws(() => parsePlan({ steps: [{ tool: "imageConvert", options: { format: "gif" } }] }), /check the settings|check format/i);
  assert.throws(() => parsePlan({ steps: [{ tool: "zipFiles", options: { custom: "value" } }] }), /check the settings/i);
  assert.throws(() => parsePages("3–1"), /in order/);
  assert.throws(() => parsePages("1, 99", 2), /between 1 and 2/);
  assert.deepEqual(parsePages("3, 1–3, 3", 4), [2, 0, 1]);
});

test("JSON and UTF-8 Base64 chain without changing numeric lexemes", async () => {
  const input = { kind: "text", text: '{"amount":9007199254740993, "text":"Café ✨", "empty":[]}' } as const;
  const plan = classifyLocal("Format JSON with 4 spaces then encode Base64 then decode Base64");
  const progress: number[] = [];
  const formatted = await runWorkflow(plan, input, (index) => progress.push(index));
  assert.deepEqual(progress, [0, 1, 2]);
  assert.deepEqual(formatted, {
    kind: "text", text: '{\n    "amount": 9007199254740993,\n    "text": "Café ✨",\n    "empty": []\n}',
  });
  const compact = await runWorkflow(classifyLocal("Minify JSON"), input);
  assert.deepEqual(compact, { kind: "text", text: '{"amount":9007199254740993,"text":"Café ✨","empty":[]}' });
  await assert.rejects(runWorkflow(classifyLocal("Format JSON"), { kind: "text", text: "{invalid}" }), /valid JSON/);
  await assert.rejects(runWorkflow(classifyLocal("Decode Base64"), { kind: "text", text: "/w==" }), /valid UTF-8/);
});

test("text tools transform, count and hash real input", async () => {
  const clean = await runWorkflow(classifyLocal("Lowercase then remove duplicate lines then sort lines then uppercase"), {
    kind: "text", text: "BANANA\r\nAPPLE\nBanana",
  });
  assert.deepEqual(clean, { kind: "text", text: "APPLE\nBANANA" });
  assert.deepEqual(await runWorkflow(classifyLocal("Count words"), { kind: "text", text: "hi 🌎\nbye" }),
    { kind: "text", text: "Words: 2\nCharacters: 8\nLines: 2" });
  assert.deepEqual(await runWorkflow(classifyLocal("Hash text"), { kind: "text", text: "abc" }),
    { kind: "text", text: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad" });
});

test("ZIP creation routes outputs and keeps colliding names distinct", async () => {
  const files = [new File(["A"], "same.txt"), new File(["B"], "SAME.TXT"), new File(["C"], "../nested.txt")];
  const result = await runWorkflow(classifyLocal("Create a ZIP"), { kind: "files", files });
  assert.equal(result.kind, "files");
  const content = unzipSync(new Uint8Array(await result.files[0].arrayBuffer()));
  assert.deepEqual(Object.keys(content), ["same.txt", "SAME-2.TXT", "-nested.txt"]);
  assert.deepEqual(Object.values(content).map((entry) => new TextDecoder().decode(entry)), ["A", "B", "C"]);
});

test("PDF steps preserve merge order and apply page extraction and rotation", async () => {
  const first = await PDFDocument.create();
  first.addPage([100, 200]);
  first.addPage([300, 400]);
  const second = await PDFDocument.create();
  second.addPage([500, 600]);
  const files = [
    new File([new Uint8Array(await first.save())], "one.pdf", { type: "application/pdf" }),
    new File([new Uint8Array(await second.save())], "two.pdf", { type: "application/pdf" }),
  ];
  const result = await runWorkflow(classifyLocal("Merge PDFs then extract pages 2–3 then rotate 90 degrees"), { kind: "pdfs", files });
  if (result.kind !== "pdfs") assert.fail("Expected PDF files.");
  const pdf = await PDFDocument.load(await result.files[0].arrayBuffer());
  assert.deepEqual(pdf.getPages().map((page) => [page.getWidth(), page.getRotation().angle]), [[300, 90], [500, 90]]);
  await assert.rejects(runWorkflow(classifyLocal("Extract PDF pages 3"), { kind: "pdfs", files: [files[0]] }), /between 1 and 2/);
});
