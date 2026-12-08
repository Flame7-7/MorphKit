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
