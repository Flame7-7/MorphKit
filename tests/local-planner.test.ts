import assert from "node:assert/strict";
import { test } from "node:test";
import { planWithModel } from "../src/lib/local-planner";

test("local planner repairs invalid JSON once and validates the model response", async () => {
  let attempts = 0;
  const plan = await planWithModel("please make these 800 pixels wide", async (messages) => {
    assert.match(messages[0].content, /imageResize.*width=/);
    if (++attempts === 1) return "not json";
    assert.match(messages.at(-1)!.content, /Validation failed/);
    return '{"steps":[{"tool":"imageResize","options":{"width":800}}]}';
  });
  assert.equal(attempts, 2);
  assert.equal(plan.steps[0].options.width, 800);
});

test("local planner rejects incompatible workflows after two attempts", async () => {
  let attempts = 0;
  await assert.rejects(planWithModel("merge the converted photos", async () => {
    attempts++;
    return '{"steps":[{"tool":"imageConvert"},{"tool":"pdfMerge"}]}';
  }), /needs PDFs/);
  assert.equal(attempts, 2);
});

test("the local model is restricted to the retrieved enum on both attempts", async () => {
  let calls = 0;
  const plan = await planWithModel("Resize image to 800px wide", async (messages, schema) => {
    const ids = (JSON.parse(schema) as { properties: { steps: { items: { properties: { tool: { enum: string[] } } } } } })
      .properties.steps.items.properties.tool.enum;
    assert.equal(ids.length, 12);
    assert.ok(ids.includes("imageResize"));
    assert.ok(!ids.includes("generateCoin"));
    if (++calls === 1) return '{"steps":[{"tool":"generateCoin","options":{}}]}';
    assert.match(messages.at(-1)!.content, /Use only tool IDs listed/);
    return '{"steps":[{"tool":"imageResize","options":{"width":800}}]}';
  });
  assert.equal(calls, 2);
  assert.equal(plan.steps[0].tool, "imageResize");
});
