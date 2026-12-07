import { runWorkflow, type ToolData } from "./runner";

self.onmessage = async (event: MessageEvent<{ plan: unknown; data: ToolData }>) => {
  try {
    const result = await runWorkflow(event.data.plan, event.data.data,
      (index) => self.postMessage({ type: "progress", index }),
      (artifact) => { if (artifact.kind === "images") self.postMessage({ type: "artifact", artifact }); });
    self.postMessage({ type: "result", result });
  } catch (error) {
    self.postMessage({ type: "error", message: error instanceof Error ? error.message : "Processing failed." });
  }
};
