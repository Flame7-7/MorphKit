# Initial JavaScript budget

Measured from the Next.js 16.5 production build with `npm run check:bundle`.

| Measurement | Gzip bytes |
| --- | ---: |
| Home page | 139,986 |
| Largest route, `/t/pdfRedactText` | 140,358 |
| Strict limit | 150,000 |
| Headroom on the largest route | 9,642 |

The check reads the initial scripts in all 371 prerendered pages, deduplicates external script URLs per page, and includes gzip-compressed inline scripts. It uses the modern browser path. Legacy `nomodule` scripts, CSS, fonts, deferred workbench chunks, workers, and runtime or model downloads are outside this initial JavaScript measurement.

CI runs the check after the production build and fails if any measured route reaches the limit.
