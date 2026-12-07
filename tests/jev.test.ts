import assert from "node:assert/strict";
import { test } from "node:test";
import { TypeSafeClient, type Fetch } from "@typesafe-ai/sdk";
import { classifyJev } from "../src/lib/jev";

function stubClient(choices: string[], probability = 0.97, inspect?: Fetch) {
  return new TypeSafeClient({
    apiKey: "mock-credential",
    baseURL: "https://mock.invalid",
    defaultModel: "jev-latest",
    compression: false,
    logLevel: "off",
    retry: { maxRetries: 0 },
    fetch: async (url, init) => {
      if (inspect) await inspect(url, init);
      return Response.json({
        model: "jev-mock",
        usage: { input_tokens: 25, output_tokens: 12 },
        answers: Object.fromEntries(choices.map((id, index) => ["operation_" + (index + 1), {
          type: "choice", choice: id, confidence: probability, probabilities: { [id]: probability },
        }])),
      });
    },
  });
}

test("official Jev SDK receives one typed Choice per operation and settings stay deterministic", async () => {
  let calls = 0;
  const client = stubClient(["imageResize", "imageConvert"], 0.97, async (url, init) => {
    calls++;
    assert.equal(url, "https://mock.invalid/v1/systemone");
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer mock-credential");
    const request = await new Response(init?.body).json();
    assert.equal(request.model, "jev-latest");
    assert.deepEqual(request.state.operations.map((operation: { instruction: string }) => operation.instruction),
      ["Downsample snapshots to 300 pixels", "save as JPEG"]);
    assert.equal(request.questions.operation_1.type, "choice");
    assert.ok(request.questions.operation_2.criteria.unsupported);
    return new Response();
  });
  const plan = await classifyJev("Downsample snapshots to 300 pixels then save as JPEG", client);
  assert.equal(calls, 1);
  assert.deepEqual(plan.steps, [
    { tool: "imageResize", options: { width: 300, axis: "width" } },
    { tool: "imageConvert", options: { format: "jpeg" } },
  ]);
});

test("Jev rejects unknown, missing, weak and incompatible choices", async () => {
  await assert.rejects(classifyJev("Make smaller", stubClient(["imageResize"], 0.24)), /couldn’t identify/);
  await assert.rejects(classifyJev("Break open a lock", stubClient(["unregistered"])), /couldn’t identify/);
  await assert.rejects(classifyJev("Resize then convert", stubClient(["imageResize"])), /couldn’t identify/);
  await assert.rejects(classifyJev("Resize then format JSON", stubClient(["imageResize", "jsonFormat"])), /needs text/);
});
