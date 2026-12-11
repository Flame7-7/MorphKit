# MorphKit launch changes

## Held-out parser baseline

Frozen before parser edits against `e192727`. The 613 cases cover all 368 existing tool IDs. The first 120 IDs were selected as common workflows by judgment because the project has no cross-user usage data. Each has at least three independently written phrases. The remaining tools have one or more. Only tool IDs were consulted to write the phrases. The 14 requested regression cases are in a separate tuning fixture.

| Scorer | Top 1 | Top 3 | Gold-stub acceptance |
| --- | ---: | ---: | ---: |
| Baseline | 10.0% | 40.0% | 83.2% |

The stub supplies the expected tool IDs and tests whether retrieval and schema validation accept them. It cannot measure real model accuracy. Top 1 requires an exact ordered plan. Top 3 checks every expected tool against the ranked choices for its clause, with the expected preceding output as context.
