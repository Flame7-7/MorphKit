import { test, expect, type Locator } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { unzipSync } from "fflate";

async function download(link: Locator) {
  await expect(link).toHaveAttribute("href", /^blob:/);
  const pending = link.page().waitForEvent("download");
  await link.click();
  return readFile(await (await pending).path());
}

test("workflow drag, undo, redo and local recipes preserve steps but leave input text out of storage", async ({page}) => {
  await page.goto("/?studio=workflow");
  const panel = page.locator(".workflow-studio");
  const add = panel.getByLabel("Add step", {exact:true});
  await add.selectOption("textUppercase");
  await add.selectOption("textTrim");
  const steps = panel.locator(".studio-steps li");
  await steps.nth(1).dragTo(steps.nth(0), {sourcePosition:{x:3,y:14},targetPosition:{x:3,y:14}});
  await expect(steps.first()).toContainText("Clean whitespace");
  await panel.getByRole("button", {name:"Undo"}).click();
  await expect(steps.first()).toContainText("Uppercase text");
  await panel.getByRole("button", {name:"Redo"}).click();
  await expect(steps.first()).toContainText("Clean whitespace");
  const input = panel.getByLabel("Workflow input", {exact:true});
  await input.fill("private source 907");
  await panel.getByLabel("Recipe name").fill("Clean headings");
  await panel.getByRole("button", {name:"Save recipe"}).click();
  await panel.getByLabel("Autosave steps").check();
  await expect(panel.getByRole("button", {name:"Restore draft"})).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("private source 907");

  await page.reload();
  await panel.getByRole("button", {name:"Restore draft"}).click();
  await expect(steps).toHaveCount(2);
  await panel.getByRole("button", {name:"Clear", exact:true}).click();
  await panel.getByRole("button", {name:"Clean headings", exact:true}).click();
  await expect(input).toHaveValue("");
  await input.fill("  New    title  ");
  await panel.getByRole("button", {name:"Run recipe"}).click();
  await expect(panel.locator(".flow-artifact pre")).toHaveText("NEW TITLE");
  const result = panel.locator(".flow-input").getByRole("link", {name:"Download result.txt"});
  expect((await download(result)).toString("utf8")).toBe("NEW TITLE");
  await steps.first().getByRole("button", {name:/Clean whitespace/}).click();
  await expect(panel.locator(".flow-artifact pre")).toHaveText("New title");
  await panel.getByRole("button", {name:"Erase draft"}).click();
  await panel.getByRole("button", {name:"Delete Clean headings"}).click();
  await page.reload();
  await expect(add).toBeVisible();
  await expect(panel.getByRole("button", {name:"Restore draft"})).toHaveCount(0);
  await expect(panel.getByRole("button", {name:"Clean headings"})).toHaveCount(0);
});

test("a real folder batch respects cancellation and retries, keeps successful outputs and applies filename templates", async ({page}, testInfo) => {
  const folder = testInfo.outputPath("batch-fixture");
  await mkdir(join(folder, "nested"), {recursive:true});
  await writeFile(join(folder, "first.txt"), "first file");
  await writeFile(join(folder, "nested", "next.txt"), "second file");
  await writeFile(join(folder, "invalid.bin"), Buffer.from([65, 0, 66]));
  await page.goto("/?studio=batch");
  const panel = page.locator(".workflow-studio");
  await panel.getByLabel("Add step", {exact:true}).selectOption("textUppercase");
  await panel.getByLabel("Filename template").fill("edited-{name}");
  const picker = page.getByLabel("Studio folder", {exact:true});
  await expect(picker).toHaveJSProperty("webkitdirectory", true);
  await picker.setInputFiles(folder);
  const rows = panel.locator(".batch-list li");
  await expect(rows).toHaveCount(3);
  const nested = rows.filter({hasText:"next.txt"});
  await expect(nested).toContainText("nested/next.txt");
  await nested.getByRole("button", {name:"Cancel", exact:true}).click();
  await panel.getByRole("button", {name:"Run batch"}).click();
  await expect(nested).toContainText("Canceled");
  await expect(rows.filter({hasText:"invalid.bin"})).toContainText("Expected plain text");
  await expect(panel.getByText("1 of 3 complete")).toBeVisible();
  const first = panel.getByRole("link", {name:"Download edited-first.txt"});
  expect((await download(first)).toString("utf8")).toBe("FIRST FILE");
  await nested.getByRole("button", {name:"Retry", exact:true}).click();
  await expect(panel.getByText("2 of 3 complete")).toBeVisible();
  const next = panel.getByRole("link", {name:"Download edited-next.txt"});
  expect((await download(next)).toString("utf8")).toBe("SECOND FILE");
  await panel.getByRole("button", {name:"Retry failed"}).click();
  await expect(rows.filter({hasText:"invalid.bin"})).toContainText("Expected plain text");
  await expect(panel.getByRole("link")).toHaveCount(2);
  const pending = page.waitForEvent("download");
  await panel.getByRole("button", {name:"Download all as ZIP"}).click();
  const entries = unzipSync(await readFile(await (await pending).path()));
  expect(Object.keys(entries).sort()).toEqual(["edited-first.txt","edited-next.txt"]);
  expect(Buffer.from(entries["edited-first.txt"]).toString()).toBe("FIRST FILE");
  expect(Buffer.from(entries["edited-next.txt"]).toString()).toBe("SECOND FILE");
});

test("the social media recipe exports three real JPEG crops in one ZIP", async ({page}) => {
  await page.goto("/?studio=workflow");
  const panel = page.locator(".workflow-studio");
  await panel.getByRole("button", {name:"Social media pack", exact:true}).click();
  await panel.getByLabel("Feed width in pixels").fill("180");
  await page.getByLabel("Studio files", {exact:true}).setInputFiles("public/demo/portrait.webp");
  await panel.getByRole("button", {name:"Run recipe"}).click();
  const zip = panel.locator(".flow-input").getByRole("link", {name:"Download morphkit.zip"});
  const entries = unzipSync(await download(zip));
  expect(Object.keys(entries).sort()).toEqual(["portrait-1x1.jpg","portrait-4x5.jpg","portrait-9x16.jpg"]);
  for (const [ratio, height] of [["1x1",180],["4x5",225],["9x16",320]] as const) {
    const bytes = Buffer.from(entries["portrait-"+ratio+".jpg"]);
    expect(bytes.readUInt16BE(0)).toBe(0xffd8);
    const size = await page.evaluate(async base64 => {
      const raw = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      const image = await createImageBitmap(new Blob([raw], {type:"image/jpeg"}));
      const dimensions = [image.width,image.height];
      image.close();
      return dimensions;
    }, bytes.toString("base64"));
    expect(size).toEqual([180,height]);
  }
});
