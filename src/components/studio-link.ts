import type { Plan } from "@/lib/workflow";

export type StudioStart = { mode?:string; files?:File[]; text?:string; plan?:Plan };
export function openStudio(detail:StudioStart={}) {
  window.dispatchEvent(new CustomEvent("morphkit-studio",{detail}));
}
export type InstallEvent = Event & {prompt():Promise<unknown>};
export let installEvent: InstallEvent | undefined;
export function setupDesktop(attach:(files:File[])=>void) {
  const prompt=(event:Event)=>{event.preventDefault();installEvent=event as InstallEvent;};
  const installed=()=>{installEvent=undefined;};
  window.addEventListener("beforeinstallprompt",prompt);
  window.addEventListener("appinstalled",installed);
  const queue=(window as Window & {launchQueue?:{setConsumer(fn:(args:{files:FileSystemFileHandle[]})=>void):void}}).launchQueue;
  queue?.setConsumer(({files})=>{
    if(files.length) void Promise.all(files.map(handle=>handle.getFile())).then(attach).catch(()=>openStudio({mode:"workflow"}));
  });
  return ()=>{window.removeEventListener("beforeinstallprompt",prompt);window.removeEventListener("appinstalled",installed);};
}
