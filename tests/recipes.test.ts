import { deepEqual } from "node:assert/strict";
import { test } from "node:test";
import { recipes } from "../src/data/recipes";
import { classifyLocal } from "../src/lib/intent";
import { parsePlan } from "../src/lib/workflow";

for (const recipe of recipes) {
  test("Recipe resolves to a valid plan: " + recipe.title, () => {
    deepEqual(parsePlan(classifyLocal(recipe.command)).steps.map(({ tool }) => tool), [...recipe.tools]);
  });
}
