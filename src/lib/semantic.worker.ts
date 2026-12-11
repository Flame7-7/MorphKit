import { indexMetadata, scoreEmbeddings } from "./semantic-index";

async function initialize() {
  const { env, pipeline } = await import(/* webpackChunkName: "heavy-transformers" */ "@huggingface/transformers");
  const wasm = env.backends.onnx.wasm;
  if (wasm) {
    wasm.numThreads = 1;
    wasm.wasmPaths = new URL("/runtime/ort/", self.location.href).href;
  }
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = new URL("/search/models/", self.location.href).href;
  env.useBrowserCache = true;
  const [info, bytes] = await Promise.all([fetch("/search/index.json"), fetch("/search/index.i8")]);
  if (!info.ok || !bytes.ok) throw new Error("Search index unavailable.");
  const metadata = indexMetadata.parse(await info.json());
  const vectors = new Int8Array(await bytes.arrayBuffer());
  const embed = await pipeline("feature-extraction", metadata.model, { dtype: "q8", device: "wasm" });
  return { metadata, vectors, embed };
}

let search: ReturnType<typeof initialize> | undefined;
self.onmessage = async ({ data }: MessageEvent<{ id: number; clauses?: string[] }>) => {
  try {
    const { metadata, vectors, embed } = await (search ??= initialize());
    if (!data.clauses) { self.postMessage({ id: data.id, ready: true }); return; }
    const batch = await embed(data.clauses, { pooling: metadata.pooling, normalize: true });
    const values = batch.data;
    if (!(values instanceof Float32Array)) throw new Error("Unexpected embedding type.");
    const rows = data.clauses.map((_, index) => {
      const start = index * metadata.dimensions;
      return scoreEmbeddings(values.subarray(start, start + metadata.dimensions), vectors, metadata);
    });
    self.postMessage({ id: data.id, rows });
  } catch (failure) {
    self.postMessage({ id: data.id, error: failure instanceof Error ? failure.message : "Search worker unavailable." });
  }
};
