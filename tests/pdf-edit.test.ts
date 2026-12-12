import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyLocal } from "../src/lib/intent";
import { parsePlan } from "../src/lib/workflow";
import { runWorkflow } from "../src/lib/runner";

test("PDF editor commands resolve to the interactive editor", () => {
  for (const prompt of ["Edit PDF", "PDF editor", "Annotate my PDF", "Highlight this PDF", "Add text to PDF"]) {
    assert.equal(classifyLocal(prompt).steps[0].tool, "pdfEdit");
  }
  assert.throws(() => parsePlan({ steps: [{tool: "pdfMerge"}, {tool: "pdfEdit"}] }), /Start with Edit PDF/);
});

test("editor prevents empty exports and ambiguous multi-file edits", async () => {
  const file = new File(["example"], "one.pdf", { type: "application/pdf" });
  const plan = classifyLocal("Edit PDF");
  await assert.rejects(runWorkflow(plan, {kind: "pdfs", files: [file]}), /Place text/);
  await assert.rejects(runWorkflow(plan, {kind: "pdfs", files: [file,file]}), /one PDF/);
});
