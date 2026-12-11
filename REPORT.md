# MorphKit launch changes

## Held-out parser baseline

Frozen before parser edits against `e192727`. The 613 cases cover all 368 existing tool IDs. The first 120 IDs were selected as common workflows by judgment because the project has no cross-user usage data. Each has at least three independently written phrases. The remaining tools have one or more. Only tool IDs were consulted to write the phrases. The 14 requested regression cases are in a separate tuning fixture.

| Scorer | Top 1 | Top 3 | Gold-stub acceptance |
| --- | ---: | ---: | ---: |
| Baseline | 10.0% | 40.0% | 83.2% |
| Updated | 27.9% | 56.1% | 83.4% |

The stub supplies the expected tool IDs and tests whether retrieval and schema validation accept them. It cannot measure real model accuracy. Top 1 requires an exact ordered plan. Top 3 checks every expected tool against the ranked choices for its clause, with the expected preceding output as context.

The scorer improved by 17.9 percentage points at top 1 and 16.1 points at top 3. It remains below the 85% and 95% targets. The separate tuning set passed all 14 cases. The real WebLLM model was not scored.

| Category | Cases | Updated top 1 | Updated top 3 |
| --- | ---: | ---: | ---: |
| Images | 105 | 32.4% | 59.0% |
| PDF | 54 | 44.4% | 63.0% |
| Text | 87 | 25.3% | 54.0% |
| Developer | 102 | 39.2% | 63.7% |
| Files | 22 | 31.8% | 59.1% |
| Media | 48 | 16.7% | 43.8% |
| Ciphers & Encodings | 19 | 15.8% | 42.1% |
| Numbers & Calculators | 107 | 13.1% | 47.7% |
| Color | 23 | 21.7% | 60.9% |
| Generators | 31 | 45.2% | 74.2% |
| Local AI | 15 | 0.0% | 40.0% |
