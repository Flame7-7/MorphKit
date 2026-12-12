import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

test("choose a PDF, arrange pages, download and continue directly to the editor", async ({ page }) => {
  const doc = await PDFDocument.create();
  doc.addPage([200,300]).drawText("First");
  doc.addPage([240,300]).drawText("Second");
  await page.goto("/");
  const [picker] = await Promise.all([page.waitForEvent("filechooser"),page.locator(".pick-files").click()]);
  await picker.setFiles({
    name:"book.pdf", mimeType:"application/pdf", buffer:Buffer.from(await doc.save()),
  });
  await page.getByRole("option",{ name:/Organize PDF pages/ }).getByRole("button").click();
  const first = page.getByRole("button",{name:"Position 1, original page 1"});
  await first.dragTo(page.getByRole("button",{name:"Position 2, original page 2"}));
  await expect(page.getByRole("button",{name:"Position 1, original page 2"})).toBeVisible();
  await page.getByRole("button",{ name:"Move earlier" }).click();
  await page.getByRole("button",{ name:"Rotate 90°" }).click();
  await page.getByRole("button",{ name:"Duplicate",exact:true }).click();
  await page.getByRole("button",{ name:"Delete",exact:true }).click();
  await page.getByRole("button",{ name:"Undo",exact:true }).click();
  await page.getByRole("button",{ name:"Save organized PDF" }).click();
  const link = page.getByRole("link",{name:"Download book-organized.pdf"});
  await expect(link).toBeVisible();
  const bytes = await link.evaluate(async (a: HTMLAnchorElement) => Array.from(new Uint8Array(await (await fetch(a.href)).arrayBuffer())));
  const saved = await PDFDocument.load(Uint8Array.from(bytes));
  expect(saved.getPages().map(p => [p.getWidth(),p.getRotation().angle])).toEqual([[200,90],[200,90],[240,0]]);
  await page.getByRole("button",{name:/Use result in another tool/}).click();
  await page.getByRole("option",{ name:/Edit PDF/ }).getByRole("button").click();
  await expect(page.locator(".pdf-scroll svg")).toBeVisible();
  await expect(page.getByText("Page 1 of 3")).toBeVisible();
});

test("pasted CSV opens as data, not a command", async ({page}) => {
  await page.goto("/");
  const sent: string[] = [];
  page.on("request", request => {
    if (request.url().includes("coffee,12") || request.postData()?.includes("coffee,12")) sent.push(request.url());
  });
  await page.getByRole("textbox",{name:"Describe a task"}).focus();
  await expect(page.locator("#command-editor-panel")).toBeVisible();
  await page.evaluate(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(["name,value\ncoffee,12"],"prices.csv",{type:"text/csv"}));
    document.activeElement?.dispatchEvent(new ClipboardEvent("paste",{bubbles:true,cancelable:true,clipboardData:transfer}));
  });
  await page.getByRole("option",{name:/CSV to JSON/}).getByRole("button").click();
  await expect(page.getByLabel("Input text")).toHaveValue("name,value\ncoffee,12");
  await expect(page.locator(".plain-text[readonly]")).toHaveValue(/coffee/);
  await expect(page.getByRole("textbox",{name:"Describe a task"})).not.toContainText("coffee");
  expect(sent).toEqual([]);
});

test("mobile shortcuts use the local favorite and recent lists", async ({page}) => {
  await page.setViewportSize({ width:360,height:800 });
  await page.addInitScript(() => {
    localStorage.setItem("morphkit-favorites", JSON.stringify(["pdfOrganize"]));
    localStorage.setItem("morphkit-recents", JSON.stringify(["pdfEdit"]));
  });
  await page.goto("/");
  await page.getByRole("button",{ name:"Recent",exact:true }).click();
  await expect(page.getByRole("navigation",{ name:"Recent tools" }).getByRole("button",{name:"Edit PDF"})).toBeVisible();
  await page.getByRole("button",{ name:"Favorites",exact:true }).click();
  await page.getByRole("navigation",{ name:"Favorites tools" }).getByRole("button",{name:"Organize PDF pages"}).click();
  await expect(page.getByRole("button",{ name:/Drop PDFs/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test("a five-page document scrolls without overlapping rows at phone width", async ({page}) => {
  await page.setViewportSize({width: 360, height: 800});
  const doc = await PDFDocument.create();
  for (let i = 0; i < 5; i++) doc.addPage([300,500]);
  await page.goto("/t/pdfOrganize");
  await page.getByLabel("Select files").setInputFiles({
    name:"mobile.pdf",mimeType:"application/pdf",buffer:Buffer.from(await doc.save()),
  });
  await expect(page.locator(".sheet-grid button")).toHaveCount(5);
  const sizes = await page.locator(".sheet-grid").evaluate(el => {
    const first = el.querySelector("button")!;
    return [el.scrollHeight > el.clientHeight,first.querySelector("canvas")!.getBoundingClientRect().bottom <= first.getBoundingClientRect().bottom,
      document.documentElement.scrollWidth];
  });
  expect(sizes).toEqual([true,true,360]);
});
