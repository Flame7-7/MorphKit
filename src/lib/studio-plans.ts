import { accepts, toolDetails, toolIds, type ToolId } from "./tools";
import { legacyImageFormat } from "./image-convert-aliases";
import { hasTool, parsePlan, type Plan, type Step } from "./workflow";

export type Recipe = { name:string; plan:Plan };
export const templates: Recipe[] = [
  {name:"YouTube thumbnail",plan:parsePlan({steps:[
    {tool:"imageBackground"},{tool:"imageBackgroundFill",options:{color:"#245649"}},
    {tool:"imagePreset",options:{preset:"YouTube thumbnail"}},{tool:"imageMeme",options:{text:"NEW VIDEO"}},
    {tool:"imageConvert",options:{format:"jpeg",quality:92}}
  ]})},
  {name:"Document submission",plan:parsePlan({steps:[
    {tool:"imageAutoContrast"},{tool:"imageConvert",options:{format:"jpeg",quality:78}},{tool:"scanDocument"}
  ]})},
  {name:"Social media pack",plan:parsePlan({steps:[{tool:"socialPack"},{tool:"zipFiles"}]})}
];

export const builderTools = toolIds.filter(id=>!legacyImageFormat(id) && id!=="pdfEdit" && id!=="pdfOrganize")
  .sort((a,b)=>toolDetails(a).title.localeCompare(toolDetails(b).title));
export function allowedAfter(previous?:Step) {
  return builderTools.filter(id=>!previous || accepts(toolDetails(id).input,toolDetails(previous.tool).output));
}
export function reorder<T>(steps:T[],from:number,to:number) {
  if (![from,to].every(i=>Number.isInteger(i) && i>=0 && i<steps.length)) throw new Error("Choose a step in this workflow.");
  const next=steps.slice();
  next.splice(to,0,...next.splice(from,1));
  return next;
}
export function readStorage(key:string):unknown {
  try {return JSON.parse(localStorage.getItem("morphkit-"+key)??"null");} catch {return null;}
}
export function persist(key:string,data:unknown) {
  try {localStorage.setItem("morphkit-"+key,JSON.stringify(data));return true;} catch {return false;}
}
export function storedRecipes():Recipe[] {
  const raw=readStorage("recipes");
  if (!Array.isArray(raw)) return [];
  return raw.slice(0,40).flatMap((v:unknown)=>{
    if (v && typeof v==="object" && "name" in v && typeof v.name==="string" && v.name.length<=60 && "plan" in v) {
      try {return [{name:v.name,plan:parsePlan(v.plan)}];} catch {return [];}
    }
    return [];
  });
}
export function savedStep(id:ToolId):Step|undefined {
  const prefs=readStorage("defaults");
  if (!prefs || typeof prefs!=="object" || !Object.hasOwn(prefs,id)) return;
  try {
    const step=parsePlan({steps:[(prefs as Record<string,unknown>)[id]]}).steps[0];
    if (step.tool===id) return step;
  } catch {return;}
}
export function saveDefault(step:Step,remove=false) {
  const old=readStorage("defaults");
  const next:Record<string,unknown> = Object.fromEntries(old && typeof old==="object" ?
    Object.entries(old).filter(([key])=>hasTool(key)) : []);
  if(remove) delete next[step.tool];
  else next[step.tool]=parsePlan({steps:[step]}).steps[0];
  return persist("defaults",next);
}
export function batchFile(file:File,input:File,template:string,position:number,part:number,tool:ToolId) {
  if (!template.trim()) return file;
  const ext = /\.[a-zA-Z0-9]{1,12}$/.exec(file.name)?.[0]??"";
  const tokens:Record<string,string> = {name:input.name.replace(/\.[^.]+$/,""),n:String(position+1).padStart(3,"0"),
    part:String(part+1),tool,result:file.name.slice(0,file.name.length-ext.length)};
  const name=template.replace(/\{(name|n|part|tool|result)\}/g,(_,key:string)=>tokens[key])
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g,"-").replace(/^[. ]+|[. ]+$/g,"").slice(0,180)||"output";
  return new File([file],name+ext,{type:file.type});
}
