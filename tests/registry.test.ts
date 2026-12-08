import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyLocal } from "../src/lib/intent";
import { runWorkflow } from "../src/lib/runner";
import { toolDetails, toolIds } from "../src/lib/tools";
import { retrieveTools } from "../src/lib/retrieval";

for (const id of toolIds) {
  test("registry contract for " + id, async () => {
    const tool = toolDetails(id);
    assert.equal(tool.id, id);
    assert.ok(tool.title.trim() && tool.description.trim() && tool.aliases.length);
    assert.ok(new Set(tool.examples.map(({ prompt }) => prompt)).size >= 3);
    for (const example of tool.examples) {
      if (example.expect === undefined) continue;
      const result = await runWorkflow({ steps: [{ tool: id, options: example.options }] }, example.input ?? { kind: "none" });
      assert.deepEqual(result, { kind: "text", text: example.expect });
    }
  });
}

test("specific image and PDF commands resolve through the ranked parser", () => {
  const requests = [
    ["add page numbers to pdf", ["pdfPageNumbers"]],
    ["compress pdf", ["pdfCompress"]],
    ["convert png to ico", ["imageIco"]],
    ["make it look vintage and blur it", ["imageSepia", "imageBlur"]],
    ["word cloud", ["wordCloud"]],
    ["make my photos smaller", ["imageCompress"]],
    ["resize to 50%", ["imageResize"]],
    ["pixelate faces", ["imageBlurFaces"]],
  ] as const;
  for (const [prompt, expected] of requests) {
    assert.deepEqual(classifyLocal(prompt).steps.map(({ tool }) => tool), expected, prompt);
    assert.ok(retrieveTools(prompt).length <= 12);
  }
});

test("the parser preserves input context across commas and extracts new tool settings", () => {
  assert.deepEqual(classifyLocal("Merge PDFs then extract text, count words").steps.map(({ tool }) => tool),
    ["pdfMerge", "pdfText", "textCount"]);
  assert.equal(classifyLocal("Convert MP3 to WAV").steps[0].options.format, "wav");
  assert.equal(classifyLocal("Resize for a YouTube banner").steps[0].options.preset, "YouTube thumbnail");
  assert.equal(classifyLocal("Add page numbers to PDF starting at 5").steps[0].options.start, 5);
  assert.equal(classifyLocal("Change video speed to 2x").steps[0].options.speed, 200);
  assert.equal(classifyLocal("webp").steps[0].options.format, "webp");
  assert.equal(classifyLocal("Change the image dimensions to 640 pixels").steps[0].options.width, 640);
  assert.equal(classifyLocal("Rotate to 180 degrees").steps[0].options.rotation, "180");
});
