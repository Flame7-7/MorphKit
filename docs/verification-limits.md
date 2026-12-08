# Scope and verification limits

The category minimums are met. The names in the request served as examples for filling out each category. This release omits some suggested variants, including AVIF export, barcode generation, PDF search redaction, image captions from a vision model, speech recognition, and model-based upscaling. The image upscaler uses browser resampling. PDF image extraction covers directly embedded JPEGs.

The parser report uses tool-authored examples, including declared aliases. It measures registry coverage and regression on those commands. Accuracy on unseen phrasing has not been measured.

The registry contract is tested for every enabled tool. Execution fixtures exercise example outputs and representative workflows. Browser-only processing uses a Chromium browser suite. The live WebGPU model download and inference require separate hardware verification. The browser suite uses a planning stub, and the local AI runner is exercised with an injected text-model stub.

The bundle gate measures modern initial script transfer, including inline scripts, on the home page and every prerendered tool page. Workbench modules, worker code, model weights, and large runtimes load later.
