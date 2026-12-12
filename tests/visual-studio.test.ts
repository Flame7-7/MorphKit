import { test } from "node:test";
import { strict as assert } from "node:assert";
import { PDFDocument, degrees } from "pdf-lib";
import { cropBox, cover, markChanges } from "../src/lib/visual-edit";
import { readEntries, exportPdf } from "../src/lib/visual-pdf";

test("photo crop clips to source edges and supports reversed drags",()=>{
  const a={x:87.4,y:120}, b={x:-100,y:10.3};
  assert.deepEqual(cropBox(a,b,100,60),{x:0,y:10,width:87,height:50});
  assert.deepEqual(cropBox(b,a,100,60),cropBox(a,b,100,60));
  assert.deepEqual(cover({width:120,height:60},90,90),{x:-45,y:0,width:180,height:90});
});

test("PDF change map highlights meaningful differences in color",()=>{
  const a=Uint8ClampedArray.from([0,0,0,255,254,254,254,255]);
  const b=Uint8ClampedArray.from([255,0,0,255,248,248,248,255]);
  assert.equal(markChanges(a,b),1);
  assert.deepEqual([...a.slice(0,4)],[215,40,87,255]);
  assert.equal(a[4],a[5]);
  assert.throws(()=>markChanges(a,b.slice(0,4)),/dimensions/);
});

test("PDF form export preserves rotation, editable fields and unmodified originals",async()=>{
  const pdf=await PDFDocument.create();
  const page=pdf.addPage([300,250]);
  page.setRotation(degrees(90));
  const form=pdf.getForm();
  const text=form.createTextField("name");
  text.setText("Original");text.addToPage(page);
  const check=form.createCheckBox("agreement");check.addToPage(page);
  const choice=form.createDropdown("status");choice.addOptions(["Draft","Final"]);choice.addToPage(page);
  const radio=form.createRadioGroup("category");radio.addOptionToPage("Docs",page);
  const locked=form.createTextField("locked");locked.enableReadOnly();locked.addToPage(page);
  const file=new File([new Uint8Array(await pdf.save())],"paper.pdf",{type:"application/pdf"});
  const entries=await readEntries(file);
  assert.equal(entries.length,4);
  for(const field of entries) field.value=({name:"Edited",agreement:"yes",status:"Final",category:"Docs"} as Record<string,string>)[field.name];
  const output=await exportPdf(file,entries,[]);
  const saved=await PDFDocument.load(await output.arrayBuffer());
  assert.equal(saved.getPage(0).getRotation().angle,90);
  const result=saved.getForm();
  assert.equal(result.getTextField("name").getText(),"Edited");
  assert.ok(result.getCheckBox("agreement").isChecked());
  assert.deepEqual(result.getDropdown("status").getSelected(),["Final"]);
  assert.equal(result.getRadioGroup("category").getSelected(),"Docs");
  assert.equal((await readEntries(file)).find(entry=>entry.name==="name")?.value,"Original");
});
