# Parser evaluation

The scoring parser got **27.9% top 1** and **56.1% top 3** on 613 held-out commands covering the original 368 tools. The same set scored 10.0% and 40.0% before the changes. The held-out phrases are frozen. The separate tuning set covers named regressions and attached-file routing.

Run `npm run eval:parser:heldout` for category scores and misses. Add `-- --summary --stub` to see how many expected plans pass the local LLM candidate shortlist and schema validator. The gold-answer stub passed **83.4%** after the changes and **83.2%** before. It does not predict real model accuracy.

`npm run eval:parser` runs the registry-example contract checks. See [REPORT.md](../REPORT.md) for measurements and methodology.
