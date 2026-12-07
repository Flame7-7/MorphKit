import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import type { FullConfig } from "@playwright/test";

export default async function setup(config: FullConfig) {
  const url = new URL(config.projects[0].use.baseURL!);
  const response = () => fetch(url, { signal: AbortSignal.timeout(1000) }).catch(() => undefined);
  if (await response()) throw new Error("Test port " + url.port + " is busy. Set MORPHKIT_TEST_PORT to a free port.");

  const server = spawn(process.execPath, [
    resolve("node_modules/next/dist/bin/next"), "start", "--hostname", url.hostname, "--port", url.port,
  ], {
    env: { ...process.env, TYPESAFE_API_KEY: "", NEXT_TELEMETRY_DISABLED: "1" },
    stdio: "ignore",
    windowsHide: true,
  });
  let launchError: Error | undefined;
  server.on("error", (error) => { launchError = error; });
  const stop = () => { if (server.exitCode === null) server.kill(); };

  try {
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline && server.exitCode === null && !launchError) {
      if ((await response())?.ok) return stop;
      await wait(200);
    }
    throw new Error("Could not start the production test server. Run npm run build and check the test port.", { cause: launchError });
  } catch (error) {
    stop();
    throw error;
  }
}
