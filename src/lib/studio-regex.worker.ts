import { testExpression, type RegexRequest } from "./studio-text";

self.onmessage = ({data}: MessageEvent<RegexRequest>) => {
  try { self.postMessage(testExpression(data)); }
  catch (e) { self.postMessage({ error:e instanceof Error ? e.message : "Invalid regular expression." }); }
};
