# Scope and verification limits

MorphKit offers 370 tools. AVIF export requires a browser canvas encoder. PDF search redaction is a beta for searchable text, and the image upscaler uses browser resampling. PDF image extraction covers directly embedded JPEGs.

The parser report measures held-out phrasings separately from regression tests and registry-authored examples. See [Parser evaluation](parser-eval.md).

The registry contract is tested for every enabled tool. Execution fixtures exercise example outputs and representative workflows. Browser-only processing uses a Chromium browser suite. The live WebGPU model download and inference require separate hardware verification. The browser suite uses a planning stub, and the local AI runner is exercised with an injected text-model stub.

The bundle gate measures modern initial script transfer, including inline scripts, on the home page and every prerendered tool page. Workbench modules, worker code, model weights, and large runtimes load later.
