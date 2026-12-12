import { expect, test, type Locator } from "@playwright/test";

async function duration(link: Locator) {
  return link.evaluate(async (el: HTMLAnchorElement) => {
    const media = document.createElement(el.download.endsWith(".mp4") ? "video" : "audio");
    try {
      return await new Promise<number>((resolve,reject) => {
        media.onloadedmetadata = () => resolve(media.duration);
        media.onerror = () => reject(new Error("Unreadable export"));
        media.src = el.href;
      });
    } finally {
      media.removeAttribute("src");
      media.load();
    }
  });
}

test("mobile timeline merges two cuts with a timed subtitle and changed speed into a playable MP4", async ({page}) => {
  test.setTimeout(65000);
  await page.setViewportSize({width:360,height:800});
  await page.goto("/?studio=media");
  await page.getByLabel("Studio files", {exact:true}).setInputFiles("tests/browser/fixtures/tones.webm");
  const cut = page.locator(".media-edit");
  await cut.getByLabel("Playhead").fill("1");
  await cut.getByRole("button", {name:"Split at playhead"}).click();
  await expect(cut.getByRole("listitem")).toHaveCount(2);
  await cut.getByRole("button", {name:"Undo"}).click();
  await expect(cut.getByRole("listitem")).toHaveCount(1);
  await cut.getByRole("button", {name:"Redo"}).click();
  await cut.getByLabel("Subtitle for this clip").fill("A subtitle");
  await cut.getByLabel("Speed").selectOption("2");
  await cut.getByRole("button", {name:"Export MP4"}).click();
  const output = page.getByRole("link", {name:"Download timeline.mp4"});
  await expect(output).toBeVisible({timeout:45000});
  expect(await duration(output)).toBeCloseTo(1.5, 1);
  expect(await cut.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
});

test("audio timeline edits a waveform, applies noise reduction, loudness and fades, and exports separate WAVs", async ({page}) => {
  test.setTimeout(65000);
  const wave = Buffer.alloc(44+16000*2);
  wave.write("RIFF"); wave.writeUInt32LE(wave.length-8,4); wave.write("WAVEfmt ",8);
  wave.writeUInt32LE(16,16); wave.writeUInt16LE(1,20); wave.writeUInt16LE(1,22);
  wave.writeUInt32LE(8000,24); wave.writeUInt32LE(16000,28); wave.writeUInt16LE(2,32); wave.writeUInt16LE(16,34);
  wave.write("data",36); wave.writeUInt32LE(wave.length-44,40);
  for(let i=44;i<wave.length;i+=2) wave.writeInt16LE(Math.round(Math.sin(i*.1)*4000),i);
  await page.goto("/?studio=media");
  await page.getByLabel("Studio files", {exact:true}).setInputFiles({name:"tone.wav",mimeType:"audio/wav",buffer:wave});
  const cut = page.locator(".media-edit");
  await expect(cut.getByRole("img", {name:"Source waveform"})).toBeVisible();
  await cut.getByLabel("Playhead").fill("0.75");
  await cut.getByRole("button", {name:"Split at playhead"}).click();
  await cut.getByRole("button", {name:"Move earlier"}).click();
  await cut.getByLabel("Normalize loudness").check();
  await cut.getByLabel("Reduce noise").check();
  await cut.getByLabel("Fade in (s)").fill("0.25");
  await cut.getByLabel("Fade out (s)").fill("0.1");
  await cut.getByLabel("Export as").selectOption("separate");
  await cut.getByRole("button", {name:"Export WAV"}).click();
  const first = page.getByRole("link", {name:"Download clip-1.wav"});
  await expect(first).toBeVisible({timeout:45000});
  expect(await duration(first)).toBeCloseTo(1.25, 1);
  expect(await duration(page.getByRole("link", {name:"Download clip-2.wav"}))).toBeCloseTo(.75, 1);
});
