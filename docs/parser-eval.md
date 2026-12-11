# Parser evaluation

The scoring parser got **27.7% top 1** and **56.1% top 3** on 613 held-out commands covering the original 368 tools. The same set scored 10.0% and 40.0% before the changes. The held-out phrases are frozen. The separate tuning set covers named regressions and attached-file routing.

Run `npm run eval:parser:heldout` for category scores and misses. Add `-- --summary --stub` to exercise the local LLM planner with two stubs. The retrieval-only stub picked **42.9%** of expected plans without using labels, compared with **44.0%** on the baseline. The gold-answer stub measured **83.4%** shortlist and schema acceptance, compared with **83.2%** on the baseline. Real model accuracy remains unmeasured.

`npm run eval:parser` runs the registry-example contract checks. See [REPORT.md](../REPORT.md) for measurements and methodology.
