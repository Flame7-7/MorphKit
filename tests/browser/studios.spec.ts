import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("photo editor crops two real images and exports individual grayscale PNGs",async ({page})=>{
  await page.goto("/");
  await page.getByRole("button",{name:"Photos",exact:true}).click();
  await page.getByRole("button",{name:/Photo editor/}).click();
  const uri = await page.evaluate(() => {
    const canvas=document.createElement("canvas");
    canvas.width=120; canvas.height=60;
    const ctx=canvas.getContext("2d")!;
    ctx.fillStyle="red";ctx.fillRect(0,0,120,60);
    return canvas.toDataURL().split(",")[1];
  });
  await page.getByLabel("Select files").setInputFiles(["one","two"].map(name=>({
    name:name+".png",mimeType:"image/png",buffer:Buffer.from(uri,"base64")
  })));
  await page.getByRole("combobox",{name:"Crop",exact:true}).selectOption("1:1");
  await page.getByRole("button",{name:"Mono",exact:true}).click();
  await page.getByText(/Individual downloads/).click();
  const download=page.getByRole("link",{name:"Download two-edited.png"});
  await expect(download).toBeVisible();
  const pixel=await download.evaluate(async (a:HTMLAnchorElement)=>{
    const bitmap=await createImageBitmap(await (await fetch(a.href)).blob());
    const ctx=document.createElement("canvas").getContext("2d")!;
    ctx.drawImage(bitmap,0,0);
    return [bitmap.width,bitmap.height,...ctx.getImageData(2,2,1,1).data];
  });
  expect(pixel.slice(0,2)).toEqual([60,60]);
  expect(pixel[2]).toBe(pixel[3]); expect(pixel[3]).toBe(pixel[4]); expect(pixel[5]).toBe(255);
  await expect(page.getByRole("button",{name:"Download all (ZIP)"})).toBeVisible();
});

test("developer table sorts actual values, filters and exports the view",async ({page})=>{
  await page.goto("/t/csvToJson");
  await page.getByLabel("Input text").fill("item,qty\npear,10\napple,2\nplum,4");
  await page.getByRole("button",{name:/qty ↕/}).click();
  await expect(page.locator("tbody td").first()).toHaveText("apple");
  await page.getByLabel("Filter rows").fill("pear");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  const pending=page.waitForEvent("download");
  await page.getByRole("button",{name:"Save view as CSV"}).click();
  expect(await readFile(await (await pending).path(),"utf8")).toBe("item,qty\npear,10");
  await page.getByRole("button",{name:"Use text in another tool"}).click();
  await page.getByLabel("Next text tool").selectOption("jsonMinify");
  await expect(page.getByLabel("Text result")).toHaveValue('[{"item":"pear","qty":"10"},{"item":"apple","qty":"2"},{"item":"plum","qty":"4"}]');
});

test("mobile unit conversions, swap and a CSS palette download",async ({page})=>{
  await page.setViewportSize({width:360,height:800});
  await page.goto("/");
  await page.getByRole("textbox",{name:"Describe a task"}).fill("100 C to F");
  await expect(page.getByRole("button",{name:"Copy result: 212 °F"})).toBeVisible();
  await page.getByRole("button",{name:/Swap units/}).click();
  await expect(page.getByRole("button",{name:/Copy result: 37.77/})).toBeVisible();
  await page.goto("/");
  await page.getByLabel("Quick tool category").selectOption("Design");
  await page.getByRole("button",{name:/Color palette/}).click();
  await expect(page.locator(".palette-swatches button")).toHaveCount(6);
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Save CSS palette"}).click();
  expect(await readFile(await (await download).path(),"utf8")).toMatch(/--color-6: #[a-f0-9]{6};/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});

test("audio trimming controls produce a real one-second WAV",async ({page})=>{
  const wave=Buffer.alloc(44+8000*2*4);
  wave.write("RIFF"); wave.writeUInt32LE(wave.length-8,4);wave.write("WAVEfmt ",8);
  wave.writeUInt32LE(16,16);wave.writeUInt16LE(1,20);wave.writeUInt16LE(1,22);
  wave.writeUInt32LE(8000,24);wave.writeUInt32LE(16000,28);wave.writeUInt16LE(2,32);wave.writeUInt16LE(16,34);
  wave.write("data",36);wave.writeUInt32LE(wave.length-44,40);
  for(let i=44;i<wave.length;i+=2)wave.writeInt16LE(Math.round(Math.sin(i*.1)*4000),i);
  await page.goto("/t/audioTrim");
  await page.getByLabel("Select files").setInputFiles({name:"fixture.wav",mimeType:"audio/wav",buffer:wave});
  await page.getByLabel("Trim end").fill("2");
  await page.getByLabel("Trim start").fill("1");
  await expect(page.getByText(/1.0 s selected/)).toBeVisible();
  await page.getByRole("button",{name:"Preview selection"}).click();
  await expect(page.getByRole("button",{name:"Pause selection"})).toBeVisible();
  await page.getByRole("button",{name:"Run tool"}).click();
  const result=page.locator(".file-result audio");
  await expect(result).toBeVisible({timeout:25000});
  await expect.poll(()=>result.evaluate((a:HTMLAudioElement)=>a.duration)).toBeCloseTo(1,1);
});

test("text handoff treats the prior result as editable input, including uppercase",async ({page})=>{
  await page.goto("/t/textTrim");
  await page.getByLabel("Input text").fill("  local    only ");
  await expect(page.getByLabel("Text result")).toHaveValue("local only");
  await page.getByRole("button",{name:"Use text in another tool"}).click();
  await page.getByLabel("Next text tool").selectOption("textUppercase");
  await expect(page.getByLabel("Input text")).toHaveValue("local only");
  await expect(page.getByLabel("Text result")).toHaveValue("LOCAL ONLY");
});

test("video selection hides duplicate settings and seeks the original clip",async ({page})=>{
  await page.goto("/t/videoTrim");
  await page.getByLabel("Select files").setInputFiles("tests/browser/fixtures/tones.webm");
  await page.getByLabel("Trim start").fill("1");
  await expect(page.locator(".tool-options")).toBeHidden();
  await expect.poll(()=>page.locator(".video-preview video").evaluate((node:HTMLVideoElement)=>node.currentTime)).toBeCloseTo(1,1);
  await expect(page.getByRole("button",{name:"Preview selection"})).toBeVisible();
});
