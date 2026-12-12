import { useState } from "react";
import { useFileUrl } from "./media-preview";
import type { ToolResult } from "@/lib/runner";

export function resultFiles(data:ToolResult) {
  return data.kind==="text"?[new File([data.text],"result.txt",{type:"text/plain"})]:data.files;
}
export function FileLink({file}:{file:File}) {
  const url=useFileUrl(file);
  return <a className="studio-download" href={url} download={file.name}>Download {file.name}</a>;
}
export function PreviewFile({file}:{file:File}) {
  const url=useFileUrl(file);
  if(!url) return null;
  if (file.type.startsWith("image/")) return <img className="studio-preview" src={url} alt={file.name}/>;
  if (file.type.startsWith("video/")) return <video className="studio-preview" controls src={url}/>;
  if (file.type.startsWith("audio/")) return <audio controls src={url}/>;
  return null;
}
export function StudioOutput({files,preview=true}:{files:File[];preview?:boolean}) {
  const [error,setError]=useState("");
  const [packing,setPacking]=useState(false);
  async function zip(){
    setPacking(true);
    try {
      if(files.reduce((sum,f)=>sum+f.size,0)>150*1024*1024) throw Error("For results over 150 MiB, save files separately.");
      const file=await (await import("@/lib/file-tools")).createZip(files);
      const link=document.createElement("a");
      link.href=URL.createObjectURL(file);link.download=file.name;link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    } catch(e){setError(e instanceof Error?e.message:"Could not package results.");}
    finally{setPacking(false);}
  }
  if(!files.length) return null;
  return <section className="studio-output">
    <div className="desk-row"><strong role="status">{files.length} {files.length===1?"export":"exports"} ready</strong>
      {files.length>1 && <button disabled={packing} onClick={()=>void zip()}>{packing?"Packaging…":"Download all as ZIP"}</button>}
    </div>
    {preview && <PreviewFile file={files[0]}/>}
    <div className="desk-row">{files.map((file,i)=><FileLink key={i} file={file}/>)}</div>
    {error && <p role="alert">{error}</p>}
  </section>;
}
