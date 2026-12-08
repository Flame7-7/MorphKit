import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument } from "pdf-lib";
import { unzipSync, zipSync } from "fflate";
import { runWorkflow } from "../src/lib/runner";
import type { ToolId } from "../src/lib/tools";
import type { ToolData } from "../src/tools/types";

function run(tool: ToolId, data: ToolData, options: Record<string, number | string> = {}) {
  return runWorkflow({ steps: [{ tool, options }] }, data);
}

test("PDF page operations change the content and order of real pages", async () => {
  const source = await PDFDocument.create();
  source.setTitle("Original");
  for (const width of [200, 300, 400]) source.addPage([width, 500]);
  const original = { kind: "pdfs" as const, files: [new File([new Uint8Array(await source.save())], "source.pdf", { type: "application/pdf" })] };
  const checks = [
    ["pdfReverse", {}, [400, 300, 200]], ["pdfDelete", { pages: "2" }, [200, 400]],
    ["pdfDuplicate", { pages: "2" }, [200, 300, 300, 400]],
    ["pdfReorder", { pages: "3, 1, 2" }, [400, 200, 300]], ["pdfBlank", { after: 2 }, [200, 300, 300, 400]],
  ] as const;
  for (const [id, options, widths] of checks) {
    const result = await run(id, original, options);
    if (result.kind !== "pdfs") assert.fail("Expected PDF files.");
    const output = await PDFDocument.load(await result.files[0].arrayBuffer());
    assert.deepEqual(output.getPages().map((page) => page.getWidth()), widths);
  }
  const numbered = await run("pdfPageNumbers", original);
  if (numbered.kind !== "pdfs") assert.fail("Expected numbered PDF.");
  const loaded = await PDFDocument.load(await numbered.files[0].arrayBuffer());
  assert.equal(loaded.getPageCount(), 3);
  assert.ok(loaded.getPage(0).node.Contents());
});

test("file operations use real bytes and sanitize ZIP paths", async () => {
  const bytes = zipSync({ "one/name.txt": new Uint8Array([65]), "two/name.txt": new Uint8Array([66]) });
  const source = { kind: "files" as const, files: [new File([new Uint8Array(bytes)], "batch.zip")] };
  assert.deepEqual(await run("fileZipList", source), { kind: "text", text: "one/name.txt\t1 B\ntwo/name.txt\t1 B" });
  const extracted = await run("fileUnzip", source);
  if (extracted.kind !== "files") assert.fail("Expected downloaded files.");
  assert.deepEqual(await Promise.all(extracted.files.map(async (file) => [file.name, await file.text()])), [["name.txt", "A"], ["name-2.txt", "B"]]);
  const zipped = await run("zipFiles", extracted);
  if (zipped.kind !== "files") assert.fail("Expected a ZIP.");
  assert.deepEqual(Object.keys(unzipSync(new Uint8Array(await zipped.files[0].arrayBuffer()))), ["name.txt", "name-2.txt"]);
});

test("no-input generators produce valid identifiers, teams, and calendar files", async () => {
  const none = { kind: "none" } as const;
  const v4 = await run("generateUuid", none);
  assert.ok(v4.kind === "text" && /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/.test(v4.text));
  const v7 = await run("generateUuidV7", none);
  assert.ok(v7.kind === "text" && /^[a-f\d]{8}-[a-f\d]{4}-7[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/.test(v7.text));
  const teams = await run("generateTeams", none, { items: "Ada, Grace, Linus, Alan", count: 2 });
  assert.ok(teams.kind === "text" && /Team 1:/.test(teams.text) && /Team 2:/.test(teams.text));
  const calendar = await run("generateCalendar", none, { title: "Demo", start: "2026-12-08" });
  if (calendar.kind !== "files") assert.fail("Expected an ICS file.");
  assert.match(await calendar.files[0].text(), /DTSTART;VALUE=DATE:20261208\r\nDTEND;VALUE=DATE:20261209/);
});

test("converters reject malformed values and calculator never evaluates source", async () => {
  const text = (value: string) => ({ kind: "text" as const, text: value });
  await assert.rejects(run("calcExpression", text("globalThis.alert(1)")), /Use numbers/);
  await assert.rejects(run("calcExpression", text("2 / 0")), /finite result/);
  await assert.rejects(run("dateWeekday", text("2025-02-29")), /valid date/);
  await assert.rejects(run("numberBase", text("2"), { from: 2, to: 10 }), /digit is out of range/);
  await assert.rejects(run("xmlToJson", text('<!DOCTYPE a SYSTEM "https://example.com"><a/>')), /unsupported/);
});

test("local AI tools pass plain input to the injected on-device model and return text", async () => {
  const sent: string[] = [];
  const result = await runWorkflow({ steps: [{ tool: "aiTranslate", options: { language: "Hindi" } }] },
    { kind: "text", text: "Hello" }, undefined, undefined, {
      async generateText(instruction, input) {
        sent.push(instruction, input);
        return "नमस्ते";
      },
    });
  assert.match(sent[0], /into Hindi/);
  assert.equal(sent[1], "Hello");
  assert.deepEqual(result, { kind: "text", text: "नमस्ते" });
});
