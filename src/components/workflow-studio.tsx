"use client";

import {useEffect, useMemo, useRef, useState} from "react";
import {allowedAfter, builderTools, persist, readStorage, reorder, savedStep, saveDefault, storedRecipes, templates} from "@/lib/studio-plans";
import {categories, kindLabels, toolDetails, type ToolId} from "@/lib/tools";
import {MAX_STEPS, MAX_TEXT, parsePlan, type Plan, type Step} from "@/lib/workflow";
import {starterPlan, filesKind, isFileKind} from "./sentence-model";
import {useWorkflow} from "./use-workflow";
import {PreviewFile, resultFiles, StudioOutput} from "./studio-output";
import {PdfStrip} from "./live-result";
import {StudioBatch} from "./studio-batch";

type Props={files:File[];fileVersion:number;initial?:Plan;text:string;batch:boolean};
type Revision={past:Step[][];steps:Step[];future:Step[][]};
const empty:Revision={past:[],steps:[],future:[]};

function defaultPlan(initial:Plan|undefined) {
  if(initial?.steps.every(s=>builderTools.includes(s.tool))) return initial.steps;
  return [];
}

function StepSettings({step,change,remember}:{step:Step;change:(step:Step)=>void;remember:(remove:boolean)=>void}){
  const [avif,setAvif]=useState(false);
  useEffect(()=>{if(step.tool==="imageConvert") document.createElement("canvas").toBlob(blob=>setAvif(blob?.type==="image/avif"),"image/avif");},[step.tool]);
  const fields=Object.entries(toolDetails(step.tool).fields);
  function patch(key:string,value?:string|number) {
    const options={...step.options};
    if(value===undefined)delete options[key];else options[key]=value;
    change({...step,options});
  }
  return <>
    <small>{toolDetails(step.tool).description}</small>
    <div className="desk-row">
      {fields.map(([key,field])=><label key={key}>{field.label}
        {field.type==="select"?<select value={step.options[key]} onChange={e=>patch(key,e.target.value)}>
          {field.values.filter(v=>v!=="avif"||avif).map(v=><option key={v}>{v}</option>)}
        </select>:<input type={field.type==="number"?"number":"text"} value={step.options[key]??""}
          {...(field.type==="number"?{min:field.min,max:field.max,placeholder:field.optional?"Optional":""}:{maxLength:field.max})}
          onChange={e=>patch(key,field.type==="number"?e.target.value===""?field.optional?undefined:"":e.target.valueAsNumber:e.target.value)}/>}
      </label>)}
    </div>
    {fields.length>0 && <div className="desk-row">
      <button onClick={()=>remember(false)}>Remember these settings</button>
      <button className="quiet" onClick={()=>remember(true)}>Forget defaults</button>
    </div>}
  </>;
}

export default function WorkflowStudio({files,initial,text,batch:folder,fileVersion}:Props) {
  const [doc,setDoc]=useState<Revision>(()=>({...empty,steps:defaultPlan(initial)}));
  const {steps}=doc;
  const [selected,setSelected]=useState(0);
  const [source,setSource]=useState(text);
  const [second,setSecond]=useState("");
  const [batch,setBatch]=useState(folder);
  const [template,setTemplate]=useState("{n}-{name}-{part}");
  const [saved,setSaved]=useState(storedRecipes);
  const [name,setName]=useState("");
  const [notice,setNotice]=useState("");
  const [filter,setFilter]=useState("");
  const [version,setVersion]=useState(0);
  const [recovery,setRecovery]=useState<Step[]|undefined>(()=>{try{return parsePlan(readStorage("studio-recovery")).steps;}catch{return;}});
  const [autosave,setAutosave]=useState(()=>readStorage("studio-autosave")===true);
  const dragged=useRef<number>(-1);
  const run=useWorkflow();
  const validated=useMemo(()=>{
    if(!steps.length)return {};
    try{return {plan:parsePlan({steps})};}catch(e){return {error:e instanceof Error?e.message:"Check your steps."};}
  },[steps]);
  const {plan}=validated;
  const kind=steps.length?toolDetails(steps[0].tool).input:undefined;
  const fileMode=kind&&isFileKind(kind);
  const individual=batch&&(fileMode||kind==="text");
  const canBatch=kind==="text"||fileMode;
  const compatible=useMemo(()=>allowedAfter(steps.at(-1)).filter(id=>{
    const t=toolDetails(id);
    return (!folder||steps.length>0||isFileKind(t.input)||t.input==="text") &&
      [t.title,...t.aliases].some(v=>v.toLowerCase().includes(filter.trim().toLowerCase()));
  }),[steps,filter]);
  const artifact=run.artifacts[selected]?.data;
  const step=steps[selected];
  useEffect(()=>{
    if(!autosave||!plan)return;
    const timer=setTimeout(()=>{
      if(persist("studio-recovery",plan))setRecovery(plan.steps);
      else setNotice("Storage unavailable. This recipe was not autosaved.");
    },400);
    return ()=>clearTimeout(timer);
  },[autosave,plan]);

  useEffect(()=>{run.clearResult();setVersion(v=>v+1);},[fileVersion]);
  function update(next:Step[],index=0,revision?:Revision){
    run.clearResult();setSelected(Math.max(0,Math.min(next.length-1,index)));
    setDoc(revision??{past:[...doc.past.slice(-39),steps],steps:next,future:[]});
    setFilter("");setNotice("");setVersion(v=>v+1);
  }
  function add(id:ToolId){
    update([...steps,savedStep(id)??starterPlan(id).steps[0]],steps.length);
  }
  function remember(remove:boolean){
    try {
      if(!saveDefault(step,remove))throw Error("Storage unavailable.");
      setNotice(remove?"Forgot saved settings.":"Saved for the next time you open this tool.");
    } catch(e){setNotice(e instanceof Error?e.message:"Could not save.");}
  }
  function saveRecipe() {
    if(!plan||!name.trim())return;
    const next=[{name:name.trim(),plan},...saved.filter(r=>r.name!==name.trim())];
    if(next.length>40){setNotice("Remove a recipe before saving another.");return;}
    if(!persist("recipes",next)){setNotice("Browser storage is unavailable.");return;}
    setSaved(next);setNotice("Saved on this device.");setName("");
  }
  function submit(){
    if(!plan||!kind)return;
    setSelected(plan.steps.length-1);
    void run.run(plan,kind==="none"?{kind}:kind==="text"?{kind,text:source}:kind==="textPair"?
      {kind,first:source,second}:{kind:filesKind(files),files});
  }
  return <section className="workflow-studio">
    <div className="desk-row recipe-line">
      <strong>Start with</strong>
      {templates.map(r=><button key={r.name} onClick={()=>update(r.plan.steps)}>{r.name}</button>)}
      {recovery && <button onClick={()=>update(recovery)}>Restore draft</button>}
    </div>
    {saved.length>0 && <div className="desk-row"><strong>My recipes</strong>{saved.map(r=><span className="recipe-pair" key={r.name}>
      <button onClick={()=>update(r.plan.steps)}>{r.name}</button>
      <button aria-label={"Delete "+r.name} onClick={()=>{
        const next=saved.filter(item=>item!==r);
        if(persist("recipes",next))setSaved(next);
      }}>×</button></span>)}</div>}
    <div className="flow-layout">
      <section>
        <div className="desk-row">
          <strong>Steps · {steps.length}/{MAX_STEPS}</strong>
          <button disabled={!doc.past.length} onClick={()=>{const last=doc.past.at(-1)!;update(last,selected,{past:doc.past.slice(0,-1),steps:last,future:[steps,...doc.future]});}}>Undo</button>
          <button disabled={!doc.future.length} onClick={()=>update(doc.future[0],selected,{past:[...doc.past,steps],steps:doc.future[0],future:doc.future.slice(1)})}>Redo</button>
          <button className="quiet" disabled={!steps.length} onClick={()=>update([])}>Clear</button>
        </div>
        <ol className="studio-steps">
          {steps.map(({tool},i)=><li key={i} draggable onDragStart={e=>{dragged.current=i;e.dataTransfer.setData("text/plain",String(i));}}
            onDragEnd={()=>{dragged.current=-1;}} onDragOver={e=>e.preventDefault()} onDrop={e=>{
              if(dragged.current<0)return;
              e.preventDefault();e.stopPropagation();update(reorder(steps,dragged.current,i),i);dragged.current=-1;
            }} data-current={selected===i}>
            <button aria-pressed={selected===i} onClick={()=>setSelected(i)}>{i+1}. {toolDetails(tool).title}
              {run.artifacts[i]?<small>✓ {run.artifacts[i].seconds.toFixed(2)} s</small>:run.running&&run.progress===i?<small>Running</small>:null}</button>
            <button disabled={!i} aria-label={"Move step "+(i+1)+" up"} onClick={()=>update(reorder(steps,i,i-1),i-1)}>↑</button>
            <button disabled={i===steps.length-1} aria-label={"Move step "+(i+1)+" down"} onClick={()=>update(reorder(steps,i,i+1),i+1)}>↓</button>
            <button aria-label={"Remove step "+(i+1)} onClick={()=>update(steps.filter((_,n)=>n!==i),i)}>×</button>
          </li>)}
        </ol>
        {steps.length<MAX_STEPS && <>
          <input type="search" placeholder="Find a tool to add" aria-label="Filter steps" value={filter} onChange={e=>setFilter(e.target.value)}/>
          <select aria-label="Add step" value="" onChange={e=>{const id=compatible.find(id=>id===e.target.value);if(id)add(id);}}>
            <option value="">{compatible.length?"Add step · "+compatible.length+" tools":"No matching tools"}</option>
            {categories.map(cat=>{const list=compatible.filter(id=>toolDetails(id).category===cat);return list.length?<optgroup key={cat} label={cat}>
              {list.map(id=><option value={id} key={id}>{toolDetails(id).title}</option>)}</optgroup>:null;})}
          </select>
          {filter && compatible.slice(0,4).map(id=><button key={id} onClick={()=>add(id)}>+ {toolDetails(id).title}</button>)}
        </>}
      </section>
      <section className="flow-step">
        {step?<><h3>{toolDetails(step.tool).title}</h3>
          <StepSettings step={step} change={s=>update(steps.map((old,i)=>i===selected?s:old),selected)} remember={remember}/>
        </>:<><h3>Build a workflow</h3><p>Choose a recipe or add the first step. Each output feeds into the next tool. Drag steps to reorder or use the arrows.</p></>}
        {validated.error&&<p role="alert">{validated.error}</p>}
        {artifact && <div className="flow-artifact">
          <strong>Step {selected+1} preview</strong>
          {artifact.kind==="text"?<pre>{artifact.text.slice(0,5000)}</pre>:
          artifact.kind==="pdfs"?<PdfStrip file={artifact.files[0]} operation="" options={{}}/>:
          <><PreviewFile file={artifact.files[0]}/><small>{artifact.files[0]?.name}</small></>}
          {artifact!==run.result && <StudioOutput files={resultFiles(artifact)} preview={false}/>}
        </div>}
      </section>
    </div>
    {plan && kind && <section className="flow-input">
      <div className="desk-row">
        <strong>Input · {kindLabels[kind]}</strong>
        {canBatch&&<label><input type="checkbox" checked={batch} onChange={e=>{setBatch(e.target.checked);run.clearResult();}}/> Process each file separately</label>}
      </div>
      {individual ? <>
        <label>Filename template <input value={template} maxLength={100} onChange={e=>setTemplate(e.target.value)}/></label>
        <small>{"Use {n}, {name}, {result}, {part} or {tool}. Extensions are added automatically."}</small>
        {files.length?<StudioBatch key={version+"-"+fileVersion} plan={plan} files={files} template={template}/>:<small>Choose files or a folder above to start a batch.</small>}
      </>:<>
        {(kind==="text"||kind==="textPair")&& <textarea aria-label="Workflow input" placeholder="Enter text" maxLength={MAX_TEXT} value={source} onChange={e=>{setSource(e.target.value);run.clearResult();}}/>}
        {kind==="textPair" && <textarea aria-label="Second workflow input" maxLength={MAX_TEXT} value={second} onChange={e=>{setSecond(e.target.value);run.clearResult();}}/>}
        {fileMode&&!files.length&&<small>Choose files above or drop them here.</small>}
        {run.running ? <button onClick={run.clearResult}>Cancel workflow</button>:<button className={run.result?"quiet":"primary"} disabled={Boolean(fileMode&&!files.length)} onClick={submit}>{run.result?"Run again":"Run recipe"}</button>}
        {run.error&&<p role="alert">{run.error}</p>}
        {run.result&&<StudioOutput files={resultFiles(run.result)} preview={false}/>}
      </>}
    </section>}
    <div className="desk-row">
      <input aria-label="Recipe name" placeholder="Name this recipe" maxLength={60} value={name} onChange={e=>setName(e.target.value)}/>
      <button disabled={!plan||!name.trim()} onClick={saveRecipe}>{saved.some(r=>r.name===name.trim())?"Update recipe":"Save recipe"}</button>
      <label><input type="checkbox" checked={autosave} onChange={e=>{
        const enabled=e.target.checked;
        if(persist("studio-autosave",enabled))setAutosave(enabled);
        else setNotice("Storage unavailable.");
      }}/> Autosave steps</label>
      {recovery&&<button className="quiet" onClick={()=>{persist("studio-recovery",null);persist("studio-autosave",false);setAutosave(false);setRecovery(undefined);}}>Erase draft</button>}
    </div>
    <small>Saved recipes and drafts include settings such as watermark text. Source files and input text stay out of recipe storage.</small>
    {notice&&<p role="status">{notice}</p>}
  </section>;
}
