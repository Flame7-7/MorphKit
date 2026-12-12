// Run from the repository root after npm run build.
import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import { unzipSync } from "fflate";
import { camera, wait } from "./camera.mjs";
import { encode } from "./render.mjs";

const dir=resolve("docs/launch/studio");
await mkdir(dir,{recursive:true});
const base="http://127.0.0.1:7398";
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port","7398"],{windowsHide:true,stdio:"inherit"});
let browser;
try {
  for(let n=0;n<40;n++){
    if(server.exitCode!==null) throw Error("Recording port in use.");
    if(await fetch(base).then(r=>r.ok).catch(()=>false)) break;
    await wait(400);
  }
  browser=await chromium.launch({executablePath:process.env.MORPHKIT_BROWSER_PATH||undefined});
  const context=await browser.newContext({viewport:{width:1440,height:810},deviceScaleFactor:4/3,colorScheme:"dark",serviceWorkers:"block"});
  const external=[];
  await context.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin===base || ["blob:","data:"].includes(url.protocol)) return route.continue();
    external.push(url.origin);return route.abort();
  });
  const p=await context.newPage();
  p.setDefaultTimeout(9000);
  const button=name=>p.getByRole("button",{name,exact:true});
  const editor=p.getByRole("textbox",{name:"Describe a task"});
  const file="public/demo/portrait.webp";
  const load=()=>p.getByLabel("Select files",{exact:true}).setInputFiles(file);
  const input=p.getByLabel("Input text",{exact:true});
  const csv="release,format,tracks\nVelvet,FLAC,12\nCrossfade,WAV,8\nNocturne,MP3,17\nStatic,FLAC,10";
  const run=button("Run recipe");
  const zip=p.locator(".flow-input a");
  await p.goto(base);
  await editor.click();
  await p.locator(".studio-choices").count();
  await p.waitForTimeout(900);
  async function reset(){
    await editor.press("Escape");await expect(editor).toBeEmpty();
    await p.evaluate(()=>window.scrollTo(0,0));
  }
  // Warm the production app and verify each matching path before capture.
  await editor.fill("Edit photos");await load();await button("Mono").click();
  await p.locator(".compare-range").waitFor();
  await reset();
  await editor.fill("CSV to JSON");await input.fill(csv);
  await p.locator("tbody").waitFor();await reset();
  await editor.fill("Social media pack");await load();
  await button("Edit workflow").click();
  await p.locator(".workflow-studio").getByText("Social media pack",{exact:true}).first().click();
  await run.click();await zip.waitFor();
  await button("Close studio").click();await reset();
  await editor.fill("100 C to F");await button("Copy result: 212 °F").waitFor();await reset();
  await p.evaluate(()=>document.fonts.ready);
  const cam=await camera(p,false,true);
  await p.addStyleTag({content:
    ".sentence-stage{width:880px!important;padding-top:42px!important}.sentence-stage:has(.sentence-controls){padding-top:20px!important}"+
    ".studio-shell{height:690px;margin-top:14px}.desk-main{padding:17px 24px}.desk-intake,.desk-title{margin-bottom:10px}.desk-title h2{font-size:20px}.desk-intake{padding:6px 12px}"+
    ".flow-input{margin-top:0;padding-top:10px}.workflow-studio{gap:10px}.flow-step{padding:12px}.flow-step h3{font-size:16px}"+
    ".studio-top{padding:8px 20px}.desk-layout{min-height:0}.flow-layout>section{gap:7px}.desk-layout>nav{padding-block:12px}"+
    ".studio-output{margin:0;padding-top:6px;gap:5px}.desk-row.recipe-line{gap:8px}"+
    "#launch-caption{opacity:1;bottom:0;z-index:20000;width:100vw;max-width:none;padding:23px 0 26px;border-radius:0;font-size:27px;background:#101112;box-shadow:0 -20px 30px #10111265;border-top:1px solid #444;letter-spacing:-.4px}"+
    "#launch-caption:before{content:attr(data-part);font-size:18px;letter-spacing:1.3px;margin-right:20px;color:#98e6c3;vertical-align:2px}"+
    "#launch-pointer{z-index:20001}#launch-end{z-index:30000}#launch-end header{font-size:45px}#launch-end h1{max-width:900px;font-size:52px}#launch-end p{font-size:28px}#launch-end .launch-links{color:#98e6c3}"+
    ".text-pair textarea{height:115px!important;min-height:115px!important}.sentence-controls{gap:9px}.photo-controls{gap:8px}.compare-image{height:214px!important}"
  });
  const clips=[],captions=[];
  let from=0,seed=12;
  const begin=async(part,label)=>{
    await p.evaluate(([part,label])=>{
      const e=document.getElementById("launch-caption");
      e.textContent=label;e.dataset.part=part;e.style.opacity=label?1:0;
    },[part,label]);
    await wait(120);
    from=cam.frames.at(-1).time;
    captions.push(label);
    console.log(part,label);
  };
  async function finish(seconds){
    await wait(200);
    const elapsed=cam.frames.at(-1).time-from;
    if(elapsed>seconds*1000)console.log("Active duration",elapsed);
    // Trim setup between chapters. Hold the actual final frame until the next cut.
    clips.push({start:from,end:cam.frames.at(-1).time,seconds});
  }
  async function type(value){
    await cam.click(editor);
    for(const ch of value){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      await p.keyboard.insertText(ch);await wait(56+seed%48);
    }
    await wait(420);
  }
  await begin("MORPHKIT","What if one command bar could edit your files?");
  await cam.move(420,250,550);await finish(2.4);
  await begin("01   /   PHOTO","Type the task. Drop in a photo.");
  await type("Edit photos");
  await cam.move(1050,320);
  await load();
  await p.locator(".compare-range").waitFor();
  await cam.click(button("Mono"));
  await wait(850);
  const range=await p.locator(".compare-range").boundingBox();
  await cam.move(range.x+range.width*.56,range.y+range.height/2);
  await p.mouse.down();
  await cam.move(range.x+range.width*.32,range.y+range.height/2,470);
  await cam.move(range.x+range.width*.69,range.y+range.height/2,910);
  await cam.move(range.x+range.width*.5,range.y+range.height/2,510);
  await p.mouse.up();
  await finish(8.8);
  await reset();await wait(310);
  await begin("02   /   UNITS","Convert a value. Flip the units.");
  await type("100 C to F");
  await button("Copy result: 212 °F").waitFor();
  await wait(560);await cam.click(p.getByRole("button",{name:/Swap units/}));
  await expect(p.getByRole("button",{name:/Copy result: 37/})).toBeVisible();
  await finish(5.6);
  await reset();await wait(310);
  await begin("03   /   DATA","Paste a CSV. Sort the rows. Export your view.");
  await type("CSV to JSON");
  await cam.click(input);await input.fill(csv);
  await p.locator("tbody").waitFor();await wait(440);
  await cam.click(p.getByRole("button",{name:/tracks ↕/}));
  await expect(p.locator("tbody td").first()).toHaveText("Crossfade");
  const save=p.waitForEvent("download");await cam.click(button("Save view as CSV"));await save;
  await finish(7.8);
  await reset();await wait(310);
  await begin("04   /   SOCIAL","One photo. Three sizes for the feed and stories.");
  await type("Social media pack");await load();
  await p.locator(".compare-range").waitFor();
  await cam.move(970,500,480);await wait(500);
  await finish(6.3);
  await cam.click(button("Edit workflow"));
  await p.locator(".workflow-studio").waitFor();
  await p.evaluate(()=>{
    const d=document.querySelector("dialog");
    for(const id of ["launch-pointer","launch-caption"]) d.append(document.getElementById(id));
  });
  await begin("STUDIO","Run a reusable recipe. Download one ZIP.");
  await cam.click(p.locator(".recipe-line").getByText("Social media pack",{exact:true}));
  await wait(380);await cam.click(run);
  await zip.waitFor();await wait(380);
  const pack=p.waitForEvent("download");await cam.click(zip);
  const entries=Object.keys(unzipSync(await readFile(await (await pack).path())));
  if(entries.length!==3)throw Error("Invalid ZIP");
  console.log(entries);
  await cam.move(1090,590);await finish(7.6);
  await p.evaluate(()=>{
    for(const id of ["launch-pointer","launch-caption"]) document.body.append(document.getElementById(id));
  });
  await button("Close studio").click();
  await cam.endCard("");
  await p.evaluate(()=>{
    document.querySelector("#launch-end h1").textContent="373 tools. One command bar.";
    document.querySelector("#launch-end p").textContent="Your files stay on your device.";
  });
  await begin("","");
  await finish(3.5);await cam.stop();
  if(external.length)throw Error("External requests: "+external.join(","));
  let clock=0;
  const ordered=[],srt=[];
  const stamp=t=>new Date(t).toISOString().slice(11,23).replace(".",",");
  for(const [i,{start,end,seconds}] of clips.entries()){
    const duration=Math.max(seconds*1000,end-start+350);
    for(const frame of cam.frames.filter(f=>f.time>=start&&f.time<=end)){
      ordered.push({...frame,time:clock+frame.time-start});
    }
    srt.push([i+1,stamp(clock)+" --> "+stamp(clock+duration),captions[i]||"MorphKit. 373 tools. One command bar."].join("\n"));
    clock+=duration;
  }
  if(clock>45000)throw Error("Retake needed, duration "+clock);
  await writeFile(resolve(dir,"captions.srt"),srt.join("\n\n")+"\n");
  await browser.close();
  await encode("morphkit-studio-x",ordered,[{start:0,end:clock,speed:1}],dir,false,{});
  console.log("Rendered",clock,"ms");
}finally{await browser?.close();server.kill();}
