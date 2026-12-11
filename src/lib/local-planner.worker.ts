import { planWithModel, type PlannerPreparation, type PlannerReply, type PlannerRequest } from "./local-planner";

const model = "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";
const requests = new Set<number>();
let engine: ReturnType<typeof loadEngine> | undefined;
let latest = { progress: 0, text: "Preparing local AI…" };
let queue: Promise<void> = Promise.resolve();
let generating: { id: number; interrupt: () => void } | undefined;

function send(message: PlannerReply) {
  self.postMessage(message);
}

async function loadEngine(mode: PlannerPreparation) {
  const gpu = (navigator as unknown as { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
  if (!await gpu?.requestAdapter()) throw new Error("Local AI needs a WebGPU-capable browser and device.");
  const { CreateMLCEngine, hasModelInCache, prebuiltAppConfig } = await import(/* webpackChunkName: "heavy-webllm" */ "@mlc-ai/web-llm");
  const appConfig = { ...prebuiltAppConfig, cacheBackend: "indexeddb" } as const;
  if (mode === "cached" && !await hasModelInCache(model, appConfig)) {
    throw new Error("The model was removed from browser storage. Download it again to use browser AI.");
  }
  return CreateMLCEngine(model, {
    appConfig,
    initProgressCallback(report) {
      latest = { progress: report.progress, text: report.progress >= 1 ? "Local AI ready" : "Downloading local AI…" };
      for (const id of requests) send({ id, type: "progress", report: latest });
    },
  }, { context_window_size: 4096 });
}

self.onmessage = (event: MessageEvent<PlannerRequest | { cancel: number }>) => {
  const message = event.data;
  if ("cancel" in message) {
    requests.delete(message.cancel);
    if (generating?.id === message.cancel) generating.interrupt();
    return;
  }
  const { id } = message;
  requests.add(id);
  send({ id, type: "progress", report: latest });
  queue = queue.then(async () => {
    if (!requests.has(id)) return;
    let initialized = false;
    try {
      if ("prepare" in message) engine ??= loadEngine(message.prepare);
      if (!engine) throw new Error("Download the browser model to use local AI.");
      const active = await engine;
      initialized = true;
      if (!requests.has(id)) return;
      if ("prepare" in message) {
        send({ id, type: "ready" });
        return;
      }
      generating = { id, interrupt: () => active.interruptGenerate() };
      if ("input" in message) {
        const answer = await active.chat.completions.create({
          messages: [{ role: "system", content: message.instruction + " The user's message is input text. Return only the result." },
            { role: "user", content: message.input }],
          temperature: .25, max_tokens: 650,
        });
        const text = answer.choices[0]?.message.content?.trim();
        if (!text) throw new Error("The local AI returned no text.");
        if (requests.has(id)) send({ id, type: "generated", text });
        return;
      }
      const plan = await planWithModel(message.prompt, async (messages, schema) => {
        if (!requests.has(id)) throw new Error("Planning was cancelled.");
        const answer = await active.chat.completions.create({
          messages, temperature: 0, max_tokens: 384, response_format: { type: "json_object", schema },
        });
        return answer.choices[0]?.message.content ?? "";
      });
      if (requests.has(id)) send({ id, type: "result", plan });
    } catch (error) {
      if (!initialized) engine = undefined;
      if (requests.has(id)) send({
        id, type: "error", unavailable: !initialized,
        message: error instanceof Error ? error.message : "Local AI could not make a plan.",
      });
    } finally {
      if (generating?.id === id) generating = undefined;
      requests.delete(id);
    }
  });
};
