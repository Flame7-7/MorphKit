# MorphKit launch changes

## Semantic command matching update

The frozen 613-command fixture stayed unchanged. Changes to cue strength and fallback confidence used the separate 16-case tuning set.

| Encoder | Quantized weights | Semantic top 1 | Semantic top 3 | Fused top 1 | Fused top 3 | Accepted plan |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| all-MiniLM-L6-v2 | 23.0 MB | 59.2% | 76.8% | 56.8% | 77.0% | 47.3% |
| bge-small-en-v1.5 | 34.0 MB | 56.6% | 74.1% | 54.2% | 73.9% | 47.5% |
| paraphrase-multilingual-MiniLM-L12-v2 | 118.3 MB | 46.8% | 67.5% | 49.8% | 69.2% | 42.4% |

MiniLM had the smallest download and the strongest standalone and fused ranking. The lexical baseline remains **27.7% top 1 / 56.1% top 3**. Fused ranking gained 29.1 and 20.9 percentage points. The **80% / 95%** goal remains open. Fusion trades 2.4 points of top-1 accuracy for 0.2 points of top-3 accuracy against standalone MiniLM. The accepted-plan metric uses the output of its own prior steps and counts abstentions as misses.

The shipped index is 568,704 bytes and encodes 1,481 registry passages. The browser loads the encoder and index from the MorphKit origin. The worker embeds command clauses on the device. Local corrections are stored in this browser and export in the tuning fixture format.

Held-out clause-count agreement was 85.8%. The two tuning cases with exact boundaries both passed, as did all 16 cases by clause count. The tuning set also matched all six labeled fields. Held-out options have no labels, so field-level accuracy remains unmeasured on that split. The shared extractor handles quoted values, recognized formats and supported unit-bound numeric fields, with tool-specific parsers still supplying existing options. Full date, ordinal, color, and ambiguous-value token handling remains incomplete.

[Category breakdown, confusion pairs and 30 worst misses](docs/parser-eval.md)

### Verification after the semantic update

- Typecheck, 425 unit tests, the production build, the bundle gate, and all 41 Playwright tests passed. Chromium initialized the bundled encoder and embedded a clause in a real worker. The largest initial JavaScript payload was 140,491 bytes gzip against the 150,000-byte budget.
- Lighthouse 13.8.0 on Chrome 158 scored 100 across all four desktop categories for home and `/t/imageResize`. Simulated-mobile performance varied across runs. Home scored 98 then 92, and resize scored 99 then 94. The final mobile run fell short of 95 on both pages. Accessibility, best practices, and SEO scored 100 on both.
- Real Smart mode accuracy remains unmeasured. Chrome 158 identified an AMD GCN 5 WebGPU adapter with shader-f16 support. Two initialization attempts reached their 180-second and 90-second deadlines before any held-out case ran. Smart mode remains off by default.
- The refreshed demo and screenshots show all four pipeline steps completed. [Demo](docs/demo.mp4) · [Light desktop](docs/morphkit-desktop.png) · [Dark desktop](docs/morphkit-desktop-dark.png) · [Mobile](docs/morphkit-mobile.png)

## Held-out parser baseline

Frozen before parser edits against `e192727`. The 613 cases cover all 368 existing tool IDs. The first 120 IDs were selected as common workflows by judgment because the project has no cross-user usage data. Each has at least three independently written phrases. The remaining tools have one or more. Only tool IDs were consulted to write the phrases. The 14 requested regression cases are in a separate tuning fixture.

| Revision | Scorer top 1 | Scorer top 3 | Retrieval-stub top 1 | Gold-stub acceptance |
| --- | ---: | ---: | ---: | ---: |
| Baseline | 10.0% | 40.0% | 44.0% | 83.2% |
| Updated with new tools | 27.7% | 56.1% | 42.9% | 83.4% |

The retrieval stub proposes the first shortlisted tool per clause without access to the labels. The gold stub supplies the expected tool IDs and tests whether retrieval and validation accept them. Both exercise the LLM planner path with a stub. Top 1 requires an exact ordered plan. Top 3 checks every expected tool against the ranked choices for its clause, with the expected preceding output as context.

The scorer improved by 17.7 percentage points at top 1 and 16.1 points at top 3. It remains below the 85% and 95% targets. It reached 27.9% top 1 before the two new tools entered the candidate pool. The separate tuning set passed all 14 cases. Real WebLLM accuracy remains unmeasured.

| Category | Cases | Updated top 1 | Updated top 3 |
| --- | ---: | ---: | ---: |
| Images | 105 | 32.4% | 59.0% |
| PDF | 54 | 42.6% | 63.0% |
| Text | 87 | 25.3% | 54.0% |
| Developer | 102 | 39.2% | 63.7% |
| Files | 22 | 31.8% | 59.1% |
| Media | 48 | 16.7% | 43.8% |
| Ciphers & Encodings | 19 | 15.8% | 42.1% |
| Numbers & Calculators | 107 | 13.1% | 47.7% |
| Color | 23 | 21.7% | 60.9% |
| Generators | 31 | 45.2% | 74.2% |
| Local AI | 15 | 0.0% | 40.0% |

## Changes and checks

- The baseline passed typecheck, 422 unit tests, the production build, the bundle budget and 33 Chromium tests.
- The parser, PDF embedding and workspace changes passed the same gates with 423 unit tests and 34 Chromium tests. The 85,148-byte EXIF-oriented JPEG produced an 86,105-byte PDF containing the original JPEG stream. Conversion receipts show formats and output size. Compression, resizing and optimization show percentages for savings and muted sizes for growth.
- The model-consent checkpoint passed with 423 unit tests and 36 Chromium tests. The browser suite simulates downloading, declining, cancelling and using a prepared local model. A real 870 MB model download and cached-WebGPU start were not exercised.
- The catalogue now includes Code 128 and EAN-13 barcode generation, browser-gated AVIF export, and beta PDF redaction. The redaction test checks the painted mask, discarded text layer and editable text on a simple unaffected page. Complex PDFs and unusual fonts still need manual review. The 2× upscaler explains that it uses resampling.
- The file tool pages now render their drop area and file picker on the first screen. Selecting a file, dropping a file, or editing the command loads the workbench. A later file drop can also change an earlier regex guess when that guess cannot accept the file.

### Typecheck

`npm run typecheck` passed on the launch build.

### Unit tests

`npm test` passed all 425 tests, including the size and orientation regression for JPEG-to-PDF.

### Production build

`npm run build` generated 370 tool routes and the offline manifest.

### Bundle budget

The launch build passed `npm run check:bundle` across 371 routes. Home was 139,986 bytes gzip. The largest route, `/t/pdfRedactText`, was 140,358 bytes against the 150,000-byte limit.

### Playwright

All 40 tests passed on the launch build, including offline reload, the real background-removal demo, and rerouting after a PDF drop. Chrome 158 returned PNG for the AVIF canvas-encoding request, so the test checked that AVIF stayed hidden. Actual AVIF encoding on a supporting browser remains unverified.

### Lighthouse

Lighthouse 13.8.0 ran against the production server on localhost with fresh Chrome 158 sessions.

| Preset | Page | Performance | Accessibility | Best practices | SEO |
| --- | --- | ---: | ---: | ---: | ---: |
| Desktop | `/` | 100 | 100 | 100 | 100 |
| Desktop | `/t/imageResize` | 100 | 100 | 100 | 100 |
| Simulated mobile | `/` | 92 | 100 | 100 | 100 |
| Simulated mobile | `/t/imageResize` | 90 | 100 | 100 | 100 |

Desktop met the 95 target in both routes. Simulated-mobile performance remains below target, with about 350 ms and 410 ms of total blocking time. On the resize page, deferring the workbench reduced simulated-mobile largest contentful paint from 3.7 s in the initial audit to 0.8 s in the launch audit.

### Demo

The [22-second recording](docs/demo.mp4) types the four-step command, drops a PNG prepared from the bundled portrait, runs the workflow, and moves the before/after slider. The displayed ZIP is 170.9 KB, 75% smaller than the supplied PNG. The final video frame and the [desktop](docs/morphkit-desktop.png) and [mobile](docs/morphkit-mobile.png) screenshots were visually checked.
