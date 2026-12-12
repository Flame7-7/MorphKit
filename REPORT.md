# MorphKit launch changes

## Studio release · December 12, 2026

The frozen 613-case fixture was unchanged. The separate 21-command tuning fixture passed all cases. The search index was regenerated with the two new tools. The semantic evaluator used the bundled quantized MiniLM model locally.

| Metric | Before | After |
|---|---:|---:|
| Rules top 1 / top 3 | 29.2% / 59.9% | 30.5% / 60.7% |
| Semantic top 1 / top 3 | 64.3% / 84.8% | 63.9% / 84.7% |
| Fused top 1 / top 3 | 64.3% / 84.8% | 63.9% / 85.3% |
| Correct accepted plans | 269 / 613 (43.9%) | 314 / 613 (51.2%) |
| Precision among accepted plans | 269 / 329 (81.8%) | 314 / 402 (78.1%) |
| Correct suggestion when offered | 227 / 281 | 158 / 207 |
| Single-clause fused top 1 / top 3 | 418 / 610 · 548 / 610 | 415 / 610 · 550 / 610 |
| Segmentation | 94.6% | 94.6% |

The changes improved top-three coverage and accepted more correct plans, but also accepted more incorrect plans. Top-one selection fell slightly. Per-clause rankings use labeled prior output. This does not measure WebLLM. Older results below describe earlier versions.

### Implementation and checks

Studio adds workflow and folder processing, photo and PDF editing, media timelines, document, developer, design and data editors, and device preferences. The public catalog now has 373 tools. See the README for supported inputs, editor limits and local data handling.

TypeScript, 528 unit tests, the production build and the JavaScript budget passed. Home grew from 146,300 to 147,294 gzip bytes. The largest route grew from 146,546 to 147,533 bytes against the 150,000-byte ceiling. Chrome passed 76 tests on the full run and the last test on rerun after updating its original one-button assumption for Open Studio. The 77 checks include real folder input, decoded social ZIP images, searchable OCR output, offline pack management, timeline renders, PDF forms and text exports. Manually reviewed Studio at 360 and 1280 pixels and verified the YouTube recipe on the demo portrait.

OS-level file registration and installation, other browsers, experimental Qwen model removal and fresh Lighthouse scores remain unverified. Autosave covers recipes and opt-in text drafts. Export visual or media edits before switching desks.

## Matching and confidence re-evaluation

The 613 held-out commands and labels stayed frozen. Rules used registry examples, regression sentences and the tuning fixture. Corpus generation used held-out embeddings only to reject leakage.

| Metric | Baseline | Splitter checkpoint | Semantic ranking plus hard cues |
| --- | ---: | ---: | ---: |
| Single-clause top 1, independent of the splitter | 399/610 (65.4%) | 399/610 (65.4%) | 421/610 (69.0%) |
| Single-clause top 3, independent of the splitter | 544/610 (89.2%) | 544/610 (89.2%) | 544/610 (89.2%) |
| Segmentation, clause-count agreement | 85.8% | 94.8% | 94.6% |
| Correct independently extracted fields, tuning only | 6/6 | 6/6 | 6/6 |
| Full accepted plans | 290/613 (47.3%) | 315/613 (51.4%) | 268/613 (43.7%) |
| Intended tool in top three when the matcher offered rows | 127/194 (65.5%) | 126/169 (74.6%) | 222/280 (79.3%) |
| Precision among accepted held-out plans | 290/417 (69.5%) | 315/442 (71.3%) | 268/330 (81.2%) |
| Whole-workflow tool top 1 / top 3 | 56.8% / 77.0% | 61.8% / 84.2% | 64.8% / 84.2% |

The tighter threshold accepted 15 of 16 tuning cases, all correct, and included the intended tool in the remaining suggestion list. On held-out commands it offered more useful suggestions, with fewer accepted plans. Suggestion inclusion measures the rows the matcher would offer for the unresolved step. Actual participant acceptance has not been measured. Held-out options have no labels, so field accuracy is measured on tuning with the intended tool supplied.

The final splitter preserved the existing contract that explicitly sequenced unsupported steps cause an error. It added 50 regression tests covering upload limits, number grouping, dates, ranges, quotes and subordinate phrases. Direction cues add 24 tests covering JSON/YAML, JSON/XML, CSV/JSON, CSV/TSV, CSV/Markdown and HTML/Markdown. The 75% / 92% / 70% targets remain open.

### Consolidated tools

**Export JPEG with quality** and **Export WebP with quality** use **Convert images** in the workspace. Both older URLs redirect with the correct format. Their old IDs remain valid for workflows and the benchmark. PNG was already in the shared converter. ICO, BMP and animated GIF have distinct processing or input requirements.

### Training and reranking

Two 5,550-passage experiments expanded the index from 568,704 to 2,699,904 bytes. The first generated pass reached **66.1% / 85.6%** on held-out. The more varied pass, with question, casual, typo-style and Hinglish templates, reached **64.1% / 84.7%**. Both had weaker tuning-set semantic top-three scores than the compact index, so the compact index remains the runtime default. The expanded-index build rejects normalized exact matches and cosine similarity above 0.88 against the frozen prompts. A build with a deliberately seeded exact match failed as expected. The training files are generated and spot-checked, with full human review still pending.

The 23.1 MB quantized MS MARCO MiniLM cross-encoder reranked the first eight candidates offline. It scored **62.3% top 1 / 78.1% top 3**, compared with **64.8% / 84.2%** before reranking. The browser uses semantic ranking with hard lexical cues. [Cross-encoder model card](https://huggingface.co/Xenova/ms-marco-MiniLM-L-6-v2)

The training entry point uses seed 2957, contrastive multiple-negatives ranking loss and registry hard negatives by default. It accepts tuning-only confusion pairs and checks that the int8 ONNX export stays under 30 MB. The experiment uses a single CPU epoch with batch size 24 and learning rate 2e-5. An older datasets release failed with the installed PyArrow, so the retry required datasets 4.4 or newer. [Sentence Transformers training](https://huggingface.co/blog/train-sentence-transformers)

The CPU run completed all 232 steps and exported a 22,986,750-byte int8 ONNX encoder. With the same compact registry passages, the trained candidate reached **70.0% / 91.1%** single-clause ranking, **65.6% / 86.0%** whole-workflow ranking, and **49.1%** accepted plans. Its top-1 gains were about one point on single clauses and 0.8 points across workflows. Both fell short of the five-point shipping gate, so the app continues to use the pretrained encoder.

The development benchmark serves 30 randomized descriptions and exports a labeled fixture plus an optional free-text response. It is outside the Next.js build. A participant fixture and human accuracy measurements are still pending.

### Verification and mobile performance

The updated production build passed typecheck, 499 unit tests, the 150,000-byte initial bundle gate and 42 Playwright tests. The suite covers the JPEG/WebP redirects, experimental opt-in, offline reload and the real search worker. Separate Chromium smoke tests confirmed all 30 benchmark entries, the export schema and the three selectable rows shown for a low-confidence semantic result. The production bench URL returned 404.

File tool routes retain the lightweight first screen. The search worker starts after 3.2 seconds and service-worker registration moved from 1 to 3.5 seconds. Lighthouse 13.8.0 ran against the production build using simulated mobile Chrome 158. A workspace package install overlapped these audits.

| Consecutive run | Home performance / blocking time | Resize performance / blocking time |
| --- | --- | --- |
| 1 | 88 / 467 ms | 91 / 376 ms |
| 2 | 96 / 236 ms | 92 / 360 ms |
| 3 | 95 / 267 ms | 95 / 264 ms |

Both pages met 95 together on the third run. The three-consecutive-run target was missed. Accessibility, best practices and SEO scored 100 throughout. Smart mode is experimental and hidden until opened in settings. No new real WebLLM accuracy measurement was made.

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

## 30 worst held-out misses

Segmentation failures outside the top three appear first. Ties follow fixture order. An abstention can still include the correct suggestion.

1. "this photo's sideways, turn it clockwise" — **segmentation**. Expected imageRotate. Suggested imageRotate, imageSepia, imageFlip.
2. "this qr photo has a url, read it" — **segmentation**. Expected imageQrRead. Suggested imageQrRead, qrCode, generateVcardQr.
3. "the pdf attachment is too heavy for my mail, shrink its file size" — **segmentation**. Expected pdfCompress. Suggested pdfCompress, pdfWatermark, pdfInfo.
4. "take out page 4 and keep the rest of the pdf" — **segmentation**. Expected pdfDelete.
5. "video file too heavy to send, reduce the bytes" — **segmentation**. Expected videoCompress. Suggested videoCompress, videoConvert, videoSpeed.
6. "need tags rather than object notation, convert this json to xml" — **segmentation**. Expected jsonToXml. Suggested textHashtags, textStripHtml, htmlEntitiesEncode.
7. "try this pattern on the sample text and show matches" — **segmentation**. Expected regexTester. Selected generateLorem → textExtract.
8. "compare the old and new passages and show edits" — **segmentation**. Expected textDiff. Suggested textDiff, aiSummarize, calcPercentageChange.
9. "remove the tags and give me just text" — **segmentation**. Expected textStripHtml. Suggested hexDecode, hexEncode, rot13.
10. "50 se 75 hua, percent increase?" — **segmentation**. Expected calcPercentageChange. Suggested calcSum, crc32, urlEncode.
11. "I went to 18 of 22 lessons, what's the attendance rate" — **segmentation**. Expected calcAttendance. Selected calcAttendanceTarget → calcAttendance.
12. "show my class attendance as a percentage from attended and total" — **segmentation**. Expected calcAttendance. Selected calcAttendance → calcSum.
13. "add up these marks then divide by how many" — **segmentation**. Expected calcMean.
14. "these are groups of eight bits, read them as text" — **segmentation**. Expected binaryDecode. Suggested binaryDecode, octalDecode, binaryEncode.
15. "these base-eight byte values are hiding a sentence, decode them" — **segmentation**. Expected octalDecode. Suggested base64Decode, hexDecode, octalEncode.
16. "give me hue, saturation and lightness for this color" — **segmentation**. Expected colorHsl. Suggested colorHsl, imageSaturation, colorHsv.
17. "convert &amp; and &lt; into the characters they represent in this html string" — **segmentation**. Expected htmlEntitiesDecode. Suggested unitPower, unitVolume, audioConvert.
18. "escape ampersands and angle brackets as HTML character references" — **segmentation**. Expected htmlEntitiesEncode. Suggested regexEscape, htmlEntitiesEncode, unicodeEscape.
19. "break apart this link into its hostname, path, port and query fields" — **segmentation**. Expected parseUrl. Suggested queryToJson, sqlFormat, jsonToQuery.
20. "what date and time does unix epoch 1700000000 represent" — **segmentation**. Expected timestampToDate. Suggested timestampToDate, dateToTimestamp, unitTime.
21. "take this table with tab separators and put commas between the cells" — **segmentation**. Expected tsvToCsv. Selected csvToTsv → textJoin.
22. "my script has Windows CRLF, switch the newlines to LF" — **segmentation**. Expected convertLineEndings. Suggested crc32, convertLineEndings, cronExplain.
23. "make this audio slowly start and fade away at the end" — **segmentation**. Expected audioFade. Suggested audioSpeed, audioSilence, audioReverse.
24. "show me the recording's codec and duration" — **segmentation**. Expected audioInfo. Suggested videoConcat, audioInfo, barcode.
25. "play this sound file backwards and export it" — **segmentation**. Expected audioReverse. Selected audioReverse → fileUnzip.
26. "this movie was filmed sideways, rotate it upright" — **segmentation**. Expected videoRotate. Suggested videoRotate, imageRotate, videoReverse.
27. "work out my car's liters per hundred kilometers from fuel used and distance" — **segmentation**. Expected calcFuelEconomy. Selected calcFuelEconomy → unitLength.
28. "make the letters alternate between lowercase and uppercase" — **segmentation**. Expected textAlternatingCase. Suggested textLowercase, textAlternatingCase, textSwapCase.
29. "erase the numbers from the text and keep the rest" — **segmentation**. Expected textRemoveDigits. Suggested textReverseWords, textRepeat, textUnique.
30. "capitalize the start of each sentence and make the rest lower case" — **segmentation**. Expected textSentenceCase. Selected textSentenceCase → textLowercase.
