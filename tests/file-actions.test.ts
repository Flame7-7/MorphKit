import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument, degrees } from "pdf-lib";
import { fileActions } from "../src/components/file-actions";
import { filesKind, starterPlan } from "../src/components/sentence-model";
import { accepts, toolDetails } from "../src/lib/tools";
import { classifyLocal } from "../src/lib/intent";
import { runWorkflow } from "../src/lib/runner";

test("file actions only propose compatible plans and limit text imports", () => {
  for (const name of ["photo.jpg", "sample.pdf", "song.wav", "movie.mp4", "text.txt", "data.json", "rows.csv", "files.zip", "other.bin"]) {
    const file = new File(["sample"], name);
    for (const files of [[file], [file,file]]) {
      const kind = filesKind(files);
      for (const id of fileActions(kind,files)) {
        const {input} = toolDetails(id);
        if (input === "text") assert.ok(files.length === 1 && /[.](txt|csv|json)$/.test(name));
        else assert.ok(accepts(input,kind), name + " -> " + id);
        assert.equal(starterPlan(id).steps[0].tool,id);
      }
    }
  }
  assert.ok(!fileActions("files",[new File([new Uint8Array(1000001)], "data.json")]).includes("jsonFormat"));
});

test("organizer exports chosen pages with independent rotations, without modifying the source", async () => {
  const pdf = await PDFDocument.create();
  pdf.addPage([200,300]);
  pdf.addPage([210,300]).setRotation(degrees(90));
  pdf.addPage([220,300]);
  const files = [new File([new Uint8Array(await pdf.save())],"pages.pdf",{type:"application/pdf"})];
  const plan = classifyLocal("organize PDF pages");
  assert.equal(plan.steps[0].tool,"pdfOrganize");
  const result = await runWorkflow(plan, {kind:"pdfs", files, layout:[
    { page:2,rotation:90 }, { page:2,rotation:0 }, { page:1,rotation:270 },
  ]});
  assert.equal(result.kind,"pdfs");
  const output = await PDFDocument.load(await result.files[0].arrayBuffer());
  assert.deepEqual(output.getPages().map(p => [p.getWidth(),p.getRotation().angle]), [[210,180],[210,90],[200,270]]);
  const original = await PDFDocument.load(await files[0].arrayBuffer());
  assert.equal(original.getPage(1).getRotation().angle,90);
  for (const layout of [[], [{page:4, rotation:0}], [{page:1,rotation:45}]]) {
    await assert.rejects(runWorkflow(plan, {kind:"pdfs", files, layout}), /pages|rotation/);
  }
});
