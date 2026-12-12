import { useEffect, useEffectEvent, useState } from "react";
import { batchFile } from "@/lib/studio-plans";
import type { Plan } from "@/lib/workflow";
import { accepts, toolDetails } from "@/lib/tools";
import type { ToolData } from "@/lib/runner";
import { filesKind } from "./sentence-model";
import { resultFiles, StudioOutput } from "./studio-output";
import { useWorkflow } from "./use-workflow";

type Job = { state:"Waiting"|"Canceled"|"Failed"|"Done"; outputs?:File[]; error?:string };
type Props = {files:File[]; plan:Plan; template:string};

async function source(file:File,plan:Plan):Promise<ToolData>{
  const input=toolDetails(plan.steps[0].tool).input;
  if (input==="text") {
    if(file.size>1000000) throw Error("Use a text file up to 1 MB.");
    const text=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
    if (text.includes("\0")) throw Error("Expected plain text.");
    return {kind:"text",text};
  }
  const kind=filesKind([file]);
  if(!accepts(input,kind)) throw Error("Incompatible file type.");
  return {kind,files:[file]};
}

function RunningFile({file,plan,finish}:{file:File;plan:Plan;finish:(job:Job)=>void}) {
  const task=useWorkflow();
  const start=useEffectEvent((data:ToolData)=>void task.run(plan,data));
  const settle=useEffectEvent(finish);
  useEffect(()=>{
    let current=true;
    void source(file,plan).then(data=>{if(current) start(data);}).catch((e:unknown)=>{
      if(current)settle({state:"Failed",error:e instanceof Error?e.message:"Could not open file."});
    });
    return ()=>{current=false;};
  },[file,plan]);
  useEffect(()=>{
    if(task.error) settle({state:"Failed",error:task.error});
    if(task.result) settle({state:"Done",outputs:resultFiles(task.result)});
  },[task.error,task.result]);
  return <span>Step {task.progress+1} / {plan.steps.length}
    <progress max={plan.steps.length} value={task.progress+(task.toolProgress?.progress??.25)} aria-label={"Progress for "+file.name}/></span>;
}

export function StudioBatch({files,plan,template}:Props) {
  const [jobs,setJobs]=useState<Job[]>(()=>files.map(()=>({state:"Waiting"})));
  const [started,setStarted]=useState(false);
  const active=started?jobs.findIndex(j=>j.state==="Waiting"):-1;
  const failed=jobs.some(j=>j.state==="Failed");
  const outputs=jobs.flatMap((job,i)=>job.outputs?.map((file,k)=>batchFile(file,files[i],template,i,k,plan.steps.at(-1)!.tool))??[]);
  function mark(index:number,next:Job){setJobs(old=>old.map((job,i)=>i===index?next:job));}
  return <>
    <div className="desk-row">
      {!started?<button className="primary" onClick={()=>setStarted(true)}>Run batch</button>:active>=0?
        <button onClick={()=>setJobs(jobs.map(j=>j.state==="Waiting"?{state:"Canceled"}:j))}>Cancel remaining</button>:
        failed && <button onClick={()=>setJobs(jobs.map(j=>j.state==="Failed"?{state:"Waiting"}:j))}>Retry failed</button>}
      <span role="status">{jobs.filter(j=>j.state==="Done").length} of {jobs.length} complete</span>
    </div>
    <ol className="batch-list">{jobs.map((job,i)=><li key={i}>
      <span>{files[i].webkitRelativePath||files[i].name}</span>
      {active===i?<RunningFile file={files[i]} plan={plan} finish={next=>mark(i,next)}/>:<small>{job.error||job.state}</small>}
      {job.state!=="Done" && <button onClick={()=>mark(i,{state:job.state==="Waiting"?"Canceled":"Waiting"})}>
        {job.state==="Waiting"?"Cancel":"Retry"}</button>}
    </li>)}</ol>
    <StudioOutput files={outputs} preview={false}/>
  </>;
}
