import assert from "node:assert/strict";
import { test } from "node:test";
import { inlineIntent } from "../src/components/card-intent";
import { starterPlan } from "../src/components/sentence-model";
import { quickTools } from "../src/data/quick-tools";
import { runWorkflow } from "../src/lib/runner";
import { classifyLocal } from "../src/lib/intent";
import { parsePlan } from "../src/lib/workflow";

test("all category shortcuts create validated starter plans", () => {
  for (const group of Object.values(quickTools)) {
    assert.equal(group.length,6);
    for (const [id] of group) assert.equal(starterPlan(id).steps[0].tool,id);
  }
});

test("all unit families resolve plain commands and compute results",async () => {
  const cases = [
    ["5 miles to km","8.04672 km"], ["convert 2 kilograms into g","2000 g"],
    ["-40 C to F","-40 °F"], ["1.5 hours in minutes","90 min"], ["2 GB to MB","2000 MB"],
    ["3 kW to W","3000 W"], ["1 bar to Pa","100000 Pa"], ["2 km² to m²","2000000 m²"],
    ["3 liters to ml","3000 ml"], ["90 km/h to m/s","25 m/s"], ["1 turn to degrees","360 deg"],
    ["2 kJ to J","2000 J"], ["1 cup to tbsp","16 tbsp (US)"],
  ];
  for(const [prompt,expected] of cases){
    const conversion = inlineIntent(prompt);
    assert.ok(conversion?.text,prompt);
    const result = await runWorkflow(conversion.plan,{kind:"text",text:conversion.text});
    assert.deepEqual(result,{kind:"text",text:expected},prompt);
  }
  assert.equal(inlineIntent("4 kg to km"),undefined);
});

test("photo commands do not block PDF editing, and reversed trim ranges fail validation",()=>{
  assert.equal(classifyLocal("Edit photos").steps[0].tool,"imageEdit");
  assert.equal(classifyLocal("Edit PDF").steps[0].tool,"pdfEdit");
  for (const tool of ["audioTrim","videoTrim"]) {
    assert.throws(()=>parsePlan({steps:[{tool,options:{start:10,end:5}}]}),/end of the clip/);
  }
});
