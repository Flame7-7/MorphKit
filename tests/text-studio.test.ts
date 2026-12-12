import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseTree, importSheet, duplicateRows, safeCsv, contrastRatio, testExpression, serializeSheet
} from "../src/lib/studio-text";

test("sheet imports safely preserve quoted data, tabs, multiline cells and a final blank row",()=>{
  const rows = [['[Category]\t"name"'],["Pears,\nConference"],[""]];
  assert.deepEqual(importSheet(serializeSheet(rows)),rows);
  assert.deepEqual(importSheet('label\titems\n"blue, red"\t10'),[["label","items"],["blue, red","10"]]);
  assert.deepEqual(importSheet('[{"name":"Apple"},{"count":2}]'),[["name","count"],["Apple",""],["","2"]]);
  assert.throws(()=>importSheet("a,b\nx"));
  assert.throws(()=>importSheet('[1,2]'));
  assert.throws(()=>importSheet("x\n"+"a\n".repeat(5001)));
});

test("duplicates keep first matches, CSV formulas are escaped and signed numbers remain numeric",()=>{
  const rows = [["name","qty"],["apple","2"],["apple","3"],["apple","2"]];
  assert.deepEqual([...duplicateRows(rows,-1)],[3]);
  assert.deepEqual([...duplicateRows(rows,0)],[2,3]);
  assert.equal(safeCsv([["  =123","@hello","-2","+.8","-A","safe"]]),"'  =123,'@hello,-2,'+.8,'-A,safe");
});

test("contrast follows relative luminance including symmetry and endpoints",()=>{
  assert.equal(contrastRatio("#000000","#ffffff"),21);
  assert.equal(contrastRatio("#ababab","#ababab"),1);
  assert.equal(contrastRatio("#333333","#668844"),contrastRatio("#668844","#333333"));
  assert.ok(contrastRatio("#777777","#ffffff")<4.5);
  assert.throws(()=>contrastRatio("#abc","#123456"));
});

test("tree rejects excessive nesting, node counts and non-finite numbers",()=>{
  assert.equal(parseTree('{"f":[true,2,null]}').size,5);
  assert.throws(()=>parseTree("[".repeat(50)+"0"+"]".repeat(50)));
  assert.throws(()=>parseTree(JSON.stringify(new Array(3001).fill(1))));
  assert.throws(()=>parseTree("1e999"));
});

test("regex returns positions, captures and literal replacement and limits expansion",()=>{
  const r = testExpression({pattern:"([0-9]+)",input:"a12 b34",flags:"g",replacement:"$1"});
  assert.deepEqual(r.matches.map(m=>[m.position,...m.groups]),[[1,"12"],[5,"34"]]);
  assert.equal(r.output,"a$1 b$1");
  assert.throws(()=>testExpression({pattern:"a",input:"a".repeat(501),flags:"g",replacement:"x"}));
});
