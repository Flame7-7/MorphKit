import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSources, checkTimeline, dimensions, initialCut, renderArgs, splitCut, timelineDuration, updateCut } from "../src/lib/media-timeline";

const file = new File([], "sample.mp4", { type: "video/mp4" });
const source = { file, duration: 4, width: 1920, height: 1080, url: "" };

test("timeline splits preserve timing, keep outer fades and clamp to the changed duration", () => {
  const original = updateCut(initialCut(0, 4), { fadeIn: 1, fadeOut: 2 });
  const [a,b] = splitCut(original, 1);
  assert.deepEqual([a.start,a.end,a.fadeIn,a.fadeOut], [0,1,.5,0]);
  assert.deepEqual([b.start,b.end,b.fadeIn,b.fadeOut], [1,4,0,1.5]);
  const fast = updateCut(b, { speed: 2 });
  assert.equal(fast.fadeOut, .75);
  assert.equal(timelineDuration([a,fast]), 2.5);
  assert.equal(original.fadeOut, 2);
  assert.throws(() => splitCut(a, .01), /0.05/);
});

test("timeline rejects bad selections and mixed audio/video, without changing valid sources", () => {
  assert.equal(checkSources([file]), true);
  assert.throws(() => checkSources([file, new File([], "sound.wav", {type:"audio/wav"})]), /only/);
  assert.throws(() => checkSources(Array(5).fill(file)), /four/);
  assert.throws(() => checkTimeline([source], [initialCut(1,2)]), /boundaries/);
  assert.throws(() => checkTimeline([source], [initialCut(0,5)]), /boundaries/);
  assert.throws(() => checkTimeline([source], [initialCut(0,NaN)]), /boundaries/);
  assert.throws(() => checkTimeline([{...source, duration:700}], [initialCut(0,601)]), /ten minutes/);
});

test("mixed video tracks pair silent clips with silence and rasterize subtitles outside filter syntax", () => {
  const size = dimensions(source);
  assert.deepEqual(size, {width:1280,height:720});
  const cuts = [initialCut(0, 2), { ...initialCut(1,3), subtitle: "example [a] ; label" }];
  const args = renderArgs(cuts, [false,true], size);
  assert.ok(args.includes("caption1.png"));
  assert.ok(!args.join(" ").includes("example"));
  assert.match(args.join(" "), /anullsrc/);
  assert.match(args.join(" "), /concat=n=2:v=1:a=1/);
  assert.match(renderArgs(cuts, [false,false], size).join(" "), /concat=n=2:v=1:a=0/);
  assert.match(renderArgs(cuts, [true,true]).join(" "), /concat=n=2:v=0:a=1/);
});
