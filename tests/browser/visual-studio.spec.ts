import { expect, test, type Page } from "@playwright/test";
import { PDFDocument, degrees } from "pdf-lib";

async function sample(page:Page) {
  const base64=await page.evaluate(()=>{
    const surface=document.createElement("canvas");
    surface.width=120;surface.height=60;
    const ctx=surface.getContext("2d")!;
    ctx.fillStyle="#e20011";ctx.fillRect(50,0,70,60);
    return surface.toDataURL().split(",")[1];
  });
  return {name:"sample.png",mimeType:"image/png",buffer:Buffer.from(base64,"base64")};
}

test("photo desk crops, replaces transparency and draws on a real PNG",async({page})=>{
  await page.setViewportSize({width:360,height:800});
  await page.goto("/?studio=photo");
  await page.getByLabel("Studio files",{exact:true}).setInputFiles(await sample(page));
  const canvas=page.getByLabel("Photo canvas");
  await expect(canvas).toBeVisible();
  await page.locator(".visual-num").getByLabel("Width").fill("90");
  await page.locator(".visual-row").getByRole("button",{name:"Background",exact:true}).click();
  await page.locator(".visual-row").getByRole("button",{name:"Color",exact:true}).click();
  await page.getByLabel("Background color").fill("#00ff00");
  await page.locator(".visual-row").getByRole("button",{name:"Pen",exact:true}).click();
  await canvas.scrollIntoViewIfNeeded();
  const bounds=(await canvas.boundingBox())!;
  await page.mouse.move(bounds.x+bounds.width*.1,bounds.y+bounds.height*.5);
  await page.mouse.down();
  await page.mouse.move(bounds.x+bounds.width*.6,bounds.y+bounds.height*.5,{steps:8});
  await page.mouse.up();
  await page.getByRole("button",{name:"Export photo",exact:true}).click();
  const link=page.getByRole("link",{name:"Download sample-studio.png"});
  const result=await link.evaluate(async(a:HTMLAnchorElement)=>{
    const bmp=await createImageBitmap(await(await fetch(a.href)).blob());
    const ctx=document.createElement("canvas").getContext("2d")!;
    ctx.drawImage(bmp,0,0);
    const pixel=(x:number,y:number)=>Array.from(ctx.getImageData(x,y,1,1).data);
    return {size:[bmp.width,bmp.height],bg:pixel(5,5),pen:pixel(28,30),source:pixel(80,5)};
  });
  expect(result).toEqual({size:[90,60],bg:[0,255,0,255],pen:[209,73,37,255],source:[226,0,17,255]});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});

test("PDF desk fills a form, adds a signature and image, and compares two PDFs",async({page})=>{
  const pdf=await PDFDocument.create();
  const sheet=pdf.addPage([200,400]);
  sheet.setRotation(degrees(90));
  pdf.getForm().createTextField("Customer").addToPage(sheet,{width:90,height:18,x:10,y:10});
  const first=Buffer.from(await pdf.save());
  sheet.drawRectangle({x:80,y:110,width:50,height:50});
  const next=Buffer.from(await pdf.save());
  await page.goto("/?studio=pdf");
  await page.getByLabel("Studio files",{exact:true}).setInputFiles([
    {name:"form.pdf",mimeType:"application/pdf",buffer:first},
    {name:"revision.pdf",mimeType:"application/pdf",buffer:next},
  ]);
  await page.getByRole("textbox",{name:"Customer"}).fill("Taylor");
  await page.getByRole("button",{name:"Signature",exact:true}).click();
  await page.getByLabel("Signature name").fill("Taylor");
  await page.getByRole("button",{name:"Write name"}).click();
  await page.getByRole("button",{name:"Use signature"}).click();
  await page.getByRole("button",{name:"Place in center"}).click();
  await page.getByRole("button",{name:"Insert image",exact:true}).click();
  await page.getByLabel("Insert PDF image").setInputFiles(await sample(page));
  await expect(page.getByRole("button",{name:"Place in center"})).toBeEnabled();
  const canvas=page.getByLabel("PDF page preview");
  await canvas.scrollIntoViewIfNeeded();
  const box=(await canvas.boundingBox())!;
  await canvas.click({position:{x:box.width*.75,y:box.height*.75}});
  await expect(page.locator(".visual-page img")).toHaveCount(2);
  await page.getByRole("button",{name:"Export PDF",exact:true}).click();
  const link=page.getByRole("link",{name:"Download form-studio.pdf"});
  const result=await link.evaluate(async(a:HTMLAnchorElement)=>{
    const url=new URL("/runtime/pdf/pdf.min.mjs",location.href).href;
    const lib=await import(url) as typeof import("pdfjs-dist");
    const task=lib.getDocument({data:new Uint8Array(await(await fetch(a.href)).arrayBuffer()),isEvalSupported:false});
    try {
      const pdf=await task.promise;
      const sheet=await pdf.getPage(1);
      const viewport=sheet.getViewport({scale:1});
      const canvas=document.createElement("canvas");
      canvas.width=viewport.width;canvas.height=viewport.height;
      await sheet.render({canvas,viewport}).promise;
      const ctx=canvas.getContext("2d")!;
      const ink=ctx.getImageData(150,75,100,50).data.some((value,index)=>index%4===0&&value<180);
      const form=await sheet.getAnnotations();
      return {value:form[0].fieldValue,ink,color:ctx.getImageData(315,150,1,1).data[1]};
    } finally {await task.destroy();}
  });
  expect(result).toEqual({value:"Taylor",ink:true,color:0});
  await page.getByRole("button",{name:"Compare",exact:true}).click();
  await expect(page.getByText(/changed preview pixels/)).toBeVisible();
  await expect(page.getByLabel("PDF differences")).toBeVisible();
});
