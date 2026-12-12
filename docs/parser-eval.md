# Parser evaluation

Tool-authored examples exercise names, aliases and workflow contracts. Held-out commands measure unseen phrasing. The 613-case fixture and its expected IDs stayed frozen. Human exports are evaluated separately and excluded from training.

Run the semantic evaluator with the bundled index for the table below. An optional reranker flag measures the top-eight cross-encoder. The tuning split is the only split used for confidence and fusion decisions.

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

## Historical held-out results

| Category | Cases | Regex 1 | Regex 3 | Semantic 1 | Semantic 3 | Fusion 1¹ | Fusion 3¹ | Accepted plan | Plan + labeled fields | Segmentation² |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Images | 105 | 34.3% | 61.9% | 68.6% | 88.6% | 68.6% | 88.6% | 50.5% | 50.5% | 96.2% |
| Overall | 613 | 29.2% | 60.2% | 64.8% | 84.2% | 64.8% | 84.2% | 43.7% | 43.7% | 94.6% |
| PDF | 54 | 44.4% | 64.8% | 63.0% | 79.6% | 63.0% | 79.6% | 48.1% | 48.1% | 96.3% |
| Media | 48 | 16.7% | 43.8% | 58.3% | 75.0% | 58.3% | 75.0% | 29.2% | 29.2% | 89.6% |
| Files | 22 | 36.4% | 68.2% | 63.6% | 81.8% | 63.6% | 81.8% | 54.5% | 54.5% | 95.5% |
| Developer | 102 | 39.2% | 67.6% | 59.8% | 86.3% | 59.8% | 86.3% | 40.2% | 40.2% | 92.2% |
| Text | 87 | 26.4% | 57.5% | 70.1% | 83.9% | 70.1% | 83.9% | 42.5% | 42.5% | 94.3% |
| Numbers & Calculators | 107 | 14.0% | 54.2% | 67.3% | 87.9% | 67.3% | 87.9% | 42.1% | 42.1% | 95.3% |
| Generators | 31 | 51.6% | 87.1% | 87.1% | 96.8% | 87.1% | 96.8% | 74.2% | 74.2% | 100.0% |
| Color | 23 | 21.7% | 60.9% | 60.9% | 82.6% | 60.9% | 82.6% | 39.1% | 39.1% | 95.7% |
| Local AI | 15 | 6.7% | 46.7% | 46.7% | 80.0% | 46.7% | 80.0% | 33.3% | 33.3% | 100.0% |
| Ciphers & Encodings | 19 | 15.8% | 42.1% | 36.8% | 52.6% | 36.8% | 52.6% | 15.8% | 15.8% | 89.5% |

Single-clause selection embeds the whole raw prompt and ignores segmentation and options. Workflow ranking uses the labeled preceding output as context. Accepted plans propagate their own selected output kinds. Suggestion inclusion measures whether an offered row contains the intended tool for the unresolved clause. Held-out options have no labels, so conditional field accuracy is reported on tuning.

## Confusions

- imageWebp → imageConvert (3)
- imageJpeg → imageConvert (2)
- imageResize → imageCompress (1)
- imageConvert → imageGif (1)
- imageStripMetadata → imageExif (1)
- imageOcr → imageAscii (1)
- imageCollage → imageGridSplit (1)
- pdfToImages → imagesToPdf (1)
- videoConvert → gifOptimize (1)
- videoFrames → videoThumbnail (1)
- audioTrim → audioSilence (1)
- jsonMinify → textJoin (1)

## Worst misses

See the 30 examples and failure reasons in [REPORT.md](../REPORT.md).
