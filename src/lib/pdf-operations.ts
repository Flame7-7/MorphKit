import { PDFDocument, PDFName, PDFRawStream, StandardFonts, degrees, rgb } from "pdf-lib";
import { requireFiles, type RunTool } from "../tools/types";
import { fileStem } from "./image-tools";
import { parsePages } from "./workflow";

const A4 = [595.28,841.89] as const;
async function save(doc:PDFDocument,name:string){
  return new File([new Uint8Array(await doc.save())],name+".pdf",{type:"application/pdf"});
}
function info(doc:PDFDocument,file:File) {
  return [file.name,"Pages: "+doc.getPageCount(),"Title: "+(doc.getTitle()||"—"),"Author: "+(doc.getAuthor()||"—"),"Size: "+file.size+" bytes"].join("\n");
}

export const run:RunTool=async(step,data)=>{
  const id:string=step.tool;
  const opts=step.options;
  const files:File[]=[];
  const reports:string[]=[];
  for(const file of requireFiles(data)){
    const original=await PDFDocument.load(await file.arrayBuffer(),{updateMetadata:false});
    const stem=fileStem(file.name);
    const pageCount=original.getPageCount();
    if(!pageCount||pageCount>2000)throw new Error("Use a PDF with between 1 and 2,000 pages.");
    const indices=original.getPageIndices();
    if(id==="pdfInfo"||id==="pdfPageCount"){
      reports.push(id==="pdfInfo"?info(original,file):String(pageCount));
      continue;
    }
    if(id==="pdfEmbeddedJpeg"){
      for(const [,object] of original.context.enumerateIndirectObjects()){
        if(!(object instanceof PDFRawStream)||object.dict.get(PDFName.of("Subtype"))?.toString()!=="/Image"||
          object.dict.get(PDFName.of("Filter"))?.toString()!=="/DCTDecode")continue;
        if(files.length>=24)throw new Error("Extract at most 24 embedded images at a time.");
        const bytes=object.getContents();
        if(bytes[0]===255&&bytes[1]===216)files.push(new File([new Uint8Array(bytes)],stem+"-image-"+(files.length+1)+".jpg",{type:"image/jpeg"}));
      }
      continue;
    }
    if(id==="pdfSplit"){
      const size=Number(opts.every);
      if(files.length+Math.ceil(pageCount/size)>24)throw new Error("Choose a larger page interval to produce at most 24 documents.");
      for(let start=0;start<pageCount;start+=size){
        const chunk=await PDFDocument.create();
        for(const page of await chunk.copyPages(original,indices.slice(start,start+size)))chunk.addPage(page);
        files.push(await save(chunk,stem+"-"+(start+1)+"-"+Math.min(pageCount,start+size)));
      }
      continue;
    }
    if(id==="pdfDelete"||id==="pdfReverse"||id==="pdfReorder"||id==="pdfDuplicate"||id==="pdfStripMetadata"){
      const output=await PDFDocument.create({updateMetadata:id!=="pdfStripMetadata"});
      let selected=indices;
      if(id==="pdfDelete"){
        const removal=new Set(parsePages(String(opts.pages),pageCount));
        selected=indices.filter(index=>!removal.has(index));
        if(!selected.length)throw new Error("Keep at least one page.");
      }else if(id==="pdfReverse")selected=[...indices].reverse();
      else if(id==="pdfReorder")selected=parsePages(String(opts.pages),pageCount);
      else if(id==="pdfDuplicate"){
        const repeated=new Set(parsePages(String(opts.pages),pageCount));
        selected=indices.flatMap(index=>repeated.has(index)?[index,index]:[index]);
      }
      for(const page of await output.copyPages(original,selected)) output.addPage(page);
      files.push(await save(output,stem+"-pages"));
      continue;
    }
    if(id==="pdfA4"||id==="pdfNup"){
      if(pageCount>100)throw new Error("Page layout supports up to 100 pages.");
      const output=await PDFDocument.create();
      const columns=id==="pdfNup"?Number(opts.columns):1;
      const rows=id==="pdfNup"?Number(opts.rows):1;
      const tileWidth=A4[0]/columns,tileHeight=A4[1]/rows;
      let sheet=output.addPage([...A4]);
      for(const [index,source] of original.getPages().entries()){
        const slot=index%(columns*rows);
        if(slot===0&&index>0)sheet=output.addPage([...A4]);
        if (!source.node.Contents()) continue;
        const embedded=await output.embedPage(source);
        const scale=Math.min((tileWidth-16)/embedded.width,(tileHeight-16)/embedded.height);
        const width=embedded.width*scale,height=embedded.height*scale;
        sheet.drawPage(embedded,{x:slot%columns*tileWidth+(tileWidth-width)/2,
          y:A4[1]-(Math.floor(slot/columns)+1)*tileHeight+(tileHeight-height)/2,width,height});
      }
      files.push(await save(output,stem+(id==="pdfA4"?"-a4":"-n-up")));
      continue;
    }
    if(id==="pdfBlank"){
      const after=Number(opts.after);
      if(after>pageCount)throw new Error("Choose a position from 0 to "+pageCount+".");
      const page=original.getPage(Math.max(0,after-1));
      original.insertPage(after,[page.getWidth(),page.getHeight()]);
    }else if(id==="pdfSetMetadata"){
      original.setTitle(String(opts.title));original.setAuthor(String(opts.author));original.setSubject(String(opts.subject));
    }else if(id==="pdfCropMargins"){
      const inset=Number(opts.inset);
      for(const page of original.getPages()){
        const box=page.getCropBox();
        if(inset*2>=Math.min(box.width,box.height))throw new Error("Choose a smaller margin for the smallest page.");
        page.setCropBox(box.x+inset,box.y+inset,box.width-2*inset,box.height-2*inset);
      }
    }else if(["pdfWatermark","pdfHeader","pdfFooter","pdfSignature"].includes(id)){
      const font=await original.embedFont(id==="pdfSignature"?StandardFonts.TimesRomanItalic:StandardFonts.Helvetica);
      const targets=id==="pdfSignature"?[original.getPage(pageCount-1)]:original.getPages();
      const text=String(opts.text);
      for(const page of targets){
        const size=Number(opts.size);
        const width = Math.min(page.getWidth()-24,font.widthOfTextAtSize(text,size));
        const watermark=id==="pdfWatermark";
        const y=watermark?page.getHeight()*.4:id==="pdfHeader"?page.getHeight()-size-12:14;
        page.drawText(text,{x:watermark?Math.max(12,(page.getWidth()-width)/2):12,y,
          font,size,maxWidth:Math.max(1,page.getWidth()-24),opacity:watermark?.3:1,
          rotate:degrees(watermark?20:0),color:rgb(.18,.18,.18)});
      }
    }else throw new Error("Choose a PDF tool.");
    files.push(await save(original,stem+"-updated"));
  }
  if(reports.length)return {kind:"text",text:reports.join("\n\n")};
  if(id==="pdfEmbeddedJpeg"){
    if(!files.length)throw new Error("No directly embedded JPEG images found.");
    return {kind:"images",files};
  }
  return {kind:"pdfs",files};
};
