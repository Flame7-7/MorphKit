# Parser evaluation

Registry-authored examples exercise declared names, aliases and plan compatibility. Their coverage is a regression check. The 613 held-out commands were frozen before these changes and cover the original 368 tools. The separate tuning fixture contains hand-labeled options and exact clause boundaries for selected cases.

Run `npm run eval:parser:heldout` for the lexical scorer or `npm run eval:semantic -- public/search` for all variants. Both commands report misses without modifying the fixtures.

## Held-out results

| Category | Cases | Regex 1 | Regex 3 | Semantic 1 | Semantic 3 | Fusion 1¹ | Fusion 3¹ | Accepted plan | Plan + labeled fields | Segmentation² |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Images | 105 | 32.4% | 59.0% | 64.8% | 81.0% | 60.0% | 78.1% | 53.3% | 53.3% | 88.6% |
| Overall | 613 | 27.7% | 56.1% | 59.2% | 76.8% | 56.8% | 77.0% | 47.3% | 47.3% | 85.8% |
| PDF | 54 | 42.6% | 63.0% | 63.0% | 74.1% | 61.1% | 79.6% | 50.0% | 50.0% | 90.7% |
| Media | 48 | 16.7% | 43.8% | 47.9% | 68.8% | 47.9% | 62.5% | 37.5% | 37.5% | 83.3% |
| Files | 22 | 31.8% | 59.1% | 59.1% | 81.8% | 59.1% | 81.8% | 36.4% | 36.4% | 86.4% |
| Developer | 102 | 39.2% | 63.7% | 55.9% | 76.5% | 57.8% | 77.5% | 52.0% | 52.0% | 82.4% |
| Text | 87 | 25.3% | 54.0% | 62.1% | 77.0% | 58.6% | 81.6% | 49.4% | 49.4% | 87.4% |
| Numbers & Calculators | 107 | 13.1% | 47.7% | 59.8% | 79.4% | 53.3% | 76.6% | 40.2% | 40.2% | 86.0% |
| Generators | 31 | 45.2% | 74.2% | 74.2% | 83.9% | 74.2% | 87.1% | 71.0% | 71.0% | 87.1% |
| Color | 23 | 21.7% | 60.9% | 56.5% | 73.9% | 56.5% | 82.6% | 47.8% | 47.8% | 82.6% |
| Local AI | 15 | 0.0% | 40.0% | 46.7% | 73.3% | 46.7% | 73.3% | 26.7% | 26.7% | 93.3% |
| Ciphers & Encodings | 19 | 15.8% | 42.1% | 36.8% | 57.9% | 31.6% | 52.6% | 26.3% | 26.3% | 68.4% |

Ranking metrics use the labeled preceding output as context in chains. Accepted plans carry forward the model's own tool choices and pass schema validation. The held-out labels contain tool IDs but no field labels, so the two plan columns are identical. The segmentation column measures clause count on held-out and exact boundaries wherever provided on tuning.

## Common confusions

| Expected → selected or suggested | Cases |
| --- | ---: |
| imageWebp → imageConvert | 3 |
| imageJpeg → imageConvert | 2 |
| pdfCompress → pdfCompress | 2 |
| pdfExtract → pdfExtract | 2 |
| pdfReorder → pdfExtract | 2 |
| videoTrim → videoTrim | 2 |
| videoFrames → videoThumbnail | 2 |
| batchRename → batchRename | 2 |
| jsonMinify → jsonFormat | 2 |
| yamlToJson → jsonToYaml | 2 |
| regexTester → regexTester | 2 |
| htmlToMarkdown → markdownToHtml | 2 |

## 30 worst misses

Cases with both a segmentation failure and a top-three miss appear first. Remaining ties follow fixture order. An empty result indicates that no complete plan passed the confidence and validation checks.

1. "isko chhota karo, image ko 320px width pe" → no accepted plan (expected imageResize).
2. "photo is too big for upload, get it below 180 kb" → imageCompress → imageCompress (expected imageCompress).
3. "this photo's sideways, turn it clockwise" → imageSepia → imageRotate (expected imageRotate).
4. "remove the location and camera details before sharing this jpeg" → imageBackground → imageExif (expected imageStripMetadata).
5. "this qr photo has a url, read it" → imageQrRead → textReadingTime (expected imageQrRead).
6. "the pdf attachment is too heavy for my mail, shrink its file size" → no accepted plan (expected pdfCompress).
7. "take out page 4 and keep the rest of the pdf" → no accepted plan (expected pdfDelete).
8. "video file too heavy to send, reduce the bytes" → no accepted plan (expected videoCompress).
9. "remove the start and end of my audio track" → no accepted plan (expected audioTrim).
10. "find duplicates among these uploads and discard extra copies" → dedupeFiles → dedupeFiles (expected dedupeFiles).
11. "need tags rather than object notation, convert this json to xml" → no accepted plan (expected jsonToXml).
12. "turn the %20s and %26s back into actual characters in this link" → no accepted plan (expected urlDecode).
13. "try this pattern on the sample text and show matches" → generateLorem → textExtract (expected regexTester).
14. "quote these brackets and dots for use inside a regexp" → textQuote → textDotCase (expected regexEscape).
15. "turn these tags into markdown headings and links" → markdownToHtml → textExtract (expected htmlToMarkdown).
16. "turn the asterisk headings and links into HTML" → no accepted plan (expected markdownToHtml).
17. "reindent this query so joins and clauses are readable" → no accepted plan (expected sqlFormat).
18. "count letters and punctuation together" → no accepted plan (expected textCountCharacters).
19. "remove leading and trailing whitespace from these strings" → no accepted plan (expected textTrim).
20. "compare the old and new passages and show edits" → no accepted plan (expected textDiff).
21. "remove the tags and give me just text" → no accepted plan (expected textStripHtml).
22. "50 se 75 hua, percent increase?" → no accepted plan (expected calcPercentageChange).
23. "work out the bmi for 80 kilograms and 1.78 meters" → no accepted plan (expected calcBMI).
24. "body mass index from my weight and height" → calcBMI → calcAspect (expected calcBMI).
25. "I went to 18 of 22 lessons, what's the attendance rate" → no accepted plan (expected calcAttendance).
26. "show my class attendance as a percentage from attended and total" → no accepted plan (expected calcAttendance).
27. "need to know what I can miss and stay above the class threshold" → calcAttendanceTarget → calcAttendance (expected calcAttendanceTarget).
28. "add up these marks then divide by how many" → no accepted plan (expected calcMean).
29. "estimate EMI from amount, term and rate" → calcLoan → calcPercentageOf (expected calcLoan).
30. "how many calendar days between Feb 10 and June 1" → no accepted plan (expected dateDifference).
