import { test, expect, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

async function exported(page:Page, name:string) {
  const link = page.getByRole("link",{name:"Download "+name,exact:true});
  await expect(link).toHaveAttribute("href",/^blob:/);
  return Buffer.from(await link.evaluate(async(a:HTMLAnchorElement)=>
    Array.from(new Uint8Array(await(await fetch(a.href)).arrayBuffer()))));
}

test("Markdown preview and exports stay local, with explicit recovery and erasure",async({page})=>{
  const leaks:string[]=[];
  await page.route("https://example.invalid/**",async route=>{leaks.push(route.request().url());await route.abort();});
  await page.goto("/?studio=documents");
  const source = page.locator(".text-bench textarea").first();
  await source.fill('# A local note\n\nA **heading**\n\n![example](https://example.invalid/test)\n\n<img src="https://example.invalid/raw" onerror="alert(0)">');
  await expect(page.locator(".tb-markdown h1")).toHaveText("A local note");
  await page.getByRole("button",{name:"Export HTML",exact:true}).click();
  const html = (await exported(page,"document.html")).toString();
  expect(html).toContain("<strong>heading</strong>");
  expect(html).not.toMatch(/example\.invalid|onerror|<img/);
  expect(leaks).toEqual([]);
  await page.getByRole("button",{name:"Export plain PDF"}).click();
  expect((await PDFDocument.load(await exported(page,"document.pdf"))).getPageCount()).toBe(1);
  await page.getByLabel("Autosave Markdown draft on this device").check();
  await expect(page.locator(".tb-draft")).toContainText("Saved on this device.");
  await page.reload();
  await page.getByRole("button",{name:"Restore draft"}).click();
  await expect(source).toHaveValue(/A local note/);
  await page.getByRole("button",{name:"Erase draft"}).click();
  await page.reload();
  await expect(source).toHaveValue("");
  await expect(page.getByRole("button",{name:"Restore draft"})).toHaveCount(0);
});

test("developer desk shows real JSON, line diffs and regex matches",async({page})=>{
  await page.goto("/?studio=developer");
  await page.getByLabel("JSON source").fill('{"years":[2024,2025]}');
  await expect(page.locator(".tb-tree")).toContainText("2024");
  await page.getByRole("button",{name:"Compare code",exact:true}).click();
  await page.getByLabel("Original code").fill("one\ntwo");
  await page.getByLabel("Revised code").fill("one\nthree");
  await expect(page.locator(".tb-remove")).toContainText("- two");
  await expect(page.locator(".tb-add")).toContainText("+ three");
  await page.getByRole("button",{name:"Regex playground",exact:true}).click();
  await page.getByLabel("Test string").fill("years 2024 2025");
  await page.getByLabel("Literal replacement").fill("X");
  await expect(page.locator(".text-bench")).toContainText("2 matches");
  await page.getByRole("button",{name:"Export replacements"}).click();
  expect((await exported(page,"replaced.txt")).toString()).toBe("years X X");
});

test("design tools export CSS, reject active SVG content and evaluate contrast at phone width",async({page})=>{
  await page.setViewportSize({width:360,height:800});
  await page.goto("/?studio=design");
  await page.getByRole("button",{name:"Add middle"}).click();
  await page.getByRole("button",{name:"Export gradient CSS"}).click();
  expect((await exported(page,"gradient.css")).toString()).toContain("#4b9989");
  await page.getByRole("button",{name:"SVG editor",exact:true}).click();
  const svg=page.getByLabel("SVG source");
  await svg.fill('<svg><script>alert("test")</script></svg>');
  await expect(page.locator(".text-bench [role=alert]")).toBeVisible();
  await svg.fill('<svg viewBox="0 0 10 10"><rect width="10" height="10" fill="#ff0000"/></svg>');
  await page.getByRole("button",{name:"Export SVG"}).click();
  expect((await exported(page,"drawing.svg")).toString()).toContain("#ff0000");
  await page.getByRole("button",{name:"Contrast checker",exact:true}).click();
  await page.getByLabel("Text hex").fill("#000000");
  await page.getByLabel("Background hex").fill("#ffffff");
  await expect(page.locator(".text-bench output")).toContainText("21.00:1");
  expect(await page.locator(".text-bench").evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
});

test("spreadsheet desk imports, plots, edits and deduplicates an actual CSV",async({page})=>{
  await page.goto("/?studio=data");
  await page.getByLabel("Studio files",{exact:true}).setInputFiles({
    name:"report.csv",mimeType:"text/csv",buffer:Buffer.from("name,items\nA,1\nB,2\nB,2")
  });
  await expect(page.locator(".tb-chart li")).toHaveCount(3);
  await page.getByRole("button",{name:"Remove duplicates",exact:true}).click();
  await expect(page.locator(".tb-chart li")).toHaveCount(2);
  await page.getByLabel("Row 1 column 2",{exact:true}).fill("9");
  await expect(page.locator(".tb-chart li").first()).toContainText("9");
  await page.getByRole("button",{name:"Export CSV",exact:true}).click();
  expect((await exported(page,"table.csv")).toString()).toBe("name,items\nA,9\nB,2");
});
