import {test,expect} from "@playwright/test";

test("home opens Studio, saves preferences and manages local offline packs",async({page,context})=>{
  test.setTimeout(90000);
  await page.goto("/");
  await page.getByRole("button",{name:/Open Studio/}).click();
  const dialog=page.getByRole("dialog");
  await dialog.getByRole("button",{name:"Preferences"}).click();
  await dialog.getByLabel("Start category").selectOption("Photos");
  const ocr=dialog.locator(".device-option").filter({hasText:"English OCR"});
  await ocr.getByText("Save offline").click({timeout:60000});
  await expect(ocr).toContainText("Available offline",{timeout:20000});
  await context.setOffline(true);
  await page.goto("/?studio=device");
  await expect(ocr).toContainText("Available offline",{timeout:15000});
  await ocr.getByText("Remove pack").click();
  await expect(ocr).toContainText("0 of");
  await dialog.getByLabel("Close studio").click();
  await expect(page.getByRole("button",{name:/Photo editor/})).toBeVisible();
});

test("document submission creates a searchable PDF",async({page})=>{
  test.setTimeout(75000);
  await page.goto("/?studio=workflow");
  await page.getByRole("button",{name:"Document submission"}).click();
  const img=await page.evaluate(()=>{
    const c=document.createElement("canvas");c.width=800;c.height=400;
    const p=c.getContext("2d")!;p.fillStyle="white";p.fillRect(0,0,800,400);
    p.fillStyle="black";p.font="50px Arial";
    for(let i=1;i<=4;i++)p.fillText("OFFLINE DOCUMENT",60,i*80);
    return c.toDataURL().split(",")[1];
  });
  await page.getByLabel("Studio files").setInputFiles({name:"scan.png",mimeType:"image/png",buffer:Buffer.from(img,"base64")});
  await page.getByRole("button",{name:"Run recipe"}).click();
  const link=page.getByRole("link",{name:"Download scan.pdf"});
  await expect(link).toBeVisible({timeout:45000});
  const result=await link.evaluate(async (a:HTMLAnchorElement)=>{
    const path="/runtime/pdf/pdf.min.mjs";
    const api=await import(path) as typeof import("pdfjs-dist");
    api.GlobalWorkerOptions.workerSrc="/runtime/pdf/pdf.worker.min.mjs";
    const pdf=await api.getDocument({data:await (await fetch(a.href)).arrayBuffer()}).promise;
    const content=await (await pdf.getPage(1)).getTextContent();
    return content.items.map(i=>"str" in i?i.str:"").join("");
  });
  expect(result).toContain("DOCUMENT");
});
