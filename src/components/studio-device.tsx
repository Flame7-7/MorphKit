"use client";

import { useEffect, useRef, useState } from "react";
import { quickTools } from "@/data/quick-tools";
import { installEvent } from "./studio-link";

type Pack={bytes:number;files:string[]};
type Inventory={build:string;packs:Record<string,Pack>};
const modelKey="morphkit-model-qwen2.5-1.5b-q4f16_1";
const megabytes=(n:number)=>(n/1048576).toFixed(1)+" MiB";
function read(key:string) {try{return localStorage.getItem(key);}catch{return null;}}
async function cacheFor(data:Inventory){
  const name="morphkit-"+data.build;
  if(!await caches.has(name))throw Error("Wait for the offline app to install, then refresh.");
  return caches.open(name);
}
async function status(data:Inventory){
  const urls=new Set((await (await cacheFor(data)).keys()).map(req=>new URL(req.url).pathname));
  return Object.fromEntries(Object.entries(data.packs).map(([name,pack])=>[name,pack.files.filter(path=>urls.has(path)).length]));
}

export default function Device(){
  const [topic,setTopic]=useState(()=>read("morphkit-home-topic")??"Recipes");
  const [list,setList]=useState(()=>read("morphkit-home-list")??"Most used");
  const [data,setData]=useState<Inventory>();
  const [counts,setCounts]=useState<Record<string,number>>({});
  const [quota,setQuota]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState("");
  const [ai,setAI]=useState(()=>read(modelKey)==="ready");
  const [search,setSearch]=useState(()=>read("morphkit-search-off")!=="1");
  const task=useRef<AbortController|null>(null);

  async function refresh(info:Inventory){
    setCounts(await status(info));
    const estimate=await navigator.storage?.estimate?.();
    if(estimate?.usage!==undefined)setQuota(megabytes(estimate.usage)+" used by this site");
  }
  useEffect(()=>{
    let stillHere=true;
    void (async()=>{
      if(process.env.NODE_ENV!=="production"||!("serviceWorker" in navigator)||!("caches" in window))
        throw Error("Offline packs require a production build on HTTPS or localhost.");
      await navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"});
      await navigator.serviceWorker.ready;
      if(!stillHere)return;
      const response=await fetch("/offline-packs.json");
      if(!response.ok)throw Error("Could not read the offline catalog.");
      const catalog:Inventory=await response.json();
      await refresh(catalog);
      setData(catalog);
    })().catch((e:unknown)=>setMessage(e instanceof Error?e.message:"Offline storage is unavailable."));
    return ()=>{stillHere=false;task.current?.abort();};
  },[]);
  function home(key:string,value:string) {
    try{localStorage.setItem("morphkit-home-"+key,value);window.dispatchEvent(new Event("studio-home"));}
    catch {setMessage("Browser storage unavailable.");}
  }
  async function update(name:string,remove:boolean){
    if(!data||task.current)return;
    const controller=new AbortController();
    task.current=controller;
    setBusy(name);setMessage("");
    try{
      const cache=await cacheFor(data);
      const files=data.packs[name].files;
      for(let i=0;i<files.length;i+=6){
        controller.signal.throwIfAborted();
        await Promise.all(files.slice(i,i+6).map(async path=>{
          if(!path.startsWith("/")||path.startsWith("//"))throw Error("Invalid offline asset.");
          if(remove){
            await cache.delete(path);
            if(path.startsWith("/search/models/")||path.startsWith("/models/modnet/")){
              if(await caches.has("transformers-cache"))await (await caches.open("transformers-cache")).delete(path);
            }
          }else if(!await cache.match(path)){
            const result=await fetch(path,{signal:controller.signal,mode:"same-origin"});
            if(!result.ok)throw Error("Missing offline resource. Reconnect and try again.");
            await cache.put(path,result);
          }
        }));
        setMessage(name+" · "+Math.min(i+6,files.length)+" of "+files.length);
      }
      if(name.startsWith("Search")){
        localStorage.setItem("morphkit-search-off",remove?"1":"0");setSearch(!remove);
      }
      setMessage(name+(remove?" removed.":" is ready offline."));
    }catch(e){setMessage(controller.signal.aborted?"Stopped. You can resume later.":e instanceof Error?e.message:"Storage unavailable.");}
    finally{task.current=null;setBusy("");await refresh(data).catch(()=>undefined);}
  }
  async function removeAI(){
    setBusy("AI");
    try{
      const {deleteModelAllInfoInCache,prebuiltAppConfig}=await import(/* webpackChunkName: "heavy-webllm" */ "@mlc-ai/web-llm");
      await deleteModelAllInfoInCache("Qwen2.5-1.5B-Instruct-q4f16_1-MLC",{...prebuiltAppConfig,cacheBackend:"indexeddb"});
      localStorage.removeItem(modelKey);setAI(false);setMessage("Smart mode removed. Reload to release any active session.");
    }catch{setMessage("Could not remove Smart mode. Try again after reloading.");}
    finally{setBusy("");}
  }
  return <section className="device-panel">
    <div className="desk-row">
      <label>Start category <select value={topic} onChange={e=>{setTopic(e.target.value);home("topic",e.target.value);}}>
        {["Recipes",...Object.keys(quickTools)].map(item=><option key={item}>{item}</option>)}</select></label>
      <label>Home shortcuts <select value={list} onChange={e=>{setList(e.target.value);home("list",e.target.value);}}>
        {["Most used","Recent","Favorites"].map(item=><option key={item}>{item}</option>)}</select></label>
    </div>
    <div className="device-option">
      <div><strong>Install MorphKit</strong>
        <small>{matchMedia("(display-mode: standalone)").matches?"Running as an installed app.":"Choose Install or Add to Home Screen in your browser menu. Supported desktop browsers can open files in the installed app."}</small></div>
      {installEvent&&<button onClick={()=>void installEvent?.prompt()}>Install app</button>}
    </div>
    <div><h3>Offline storage</h3><small>{quota || "Checking browser storage…"} · Extra packs load locally after installation.</small></div>
    <label><input type="checkbox" checked={search} onChange={e=>{try{
      localStorage.setItem("morphkit-search-off",e.target.checked?"0":"1");
      setSearch(e.target.checked);setMessage("Search preference saved. Reload to apply.");
    }catch{setMessage("Browser storage unavailable.");}}}/> Load semantic search automatically</label>
    {message&&<p role="status">{message}</p>}
    {!data&&!message&&<small>Preparing the offline catalog…</small>}
    {data&&Object.entries(data.packs).map(([name,pack])=><div key={name} className="device-option">
      <div><strong>{name}</strong><small>{megabytes(pack.bytes)} · {counts[name]===pack.files.length?"Available offline":(counts[name]??0)+" of "+pack.files.length+" files saved"}</small></div>
      {busy===name?<button onClick={()=>task.current?.abort()}>Cancel</button>:<>
        {counts[name]!==pack.files.length&&<button disabled={!!busy} onClick={()=>void update(name,false)}>Save offline</button>}
        {!!counts[name]&&<button disabled={!!busy} onClick={()=>void update(name,true)}>Remove pack</button>}
      </>}
    </div>)}
    {ai&&<div className="device-option"><div>Experimental Smart mode<small>Qwen · IndexedDB</small></div>
      <button disabled={!!busy} onClick={()=>void removeAI()}>Remove model</button></div>}
    <small>Opening an online tool can download its assets again. Removing a pack leaves recipes and personal files untouched.</small>
  </section>;
}
