import { decodeImage, fileStem, surface } from "./image-tools";
import { fit, png } from "./image-effects";
import { requireFiles, requireText, type RunTool } from "../tools/types";

function exif(bytes: ArrayBuffer) {
  const view = new DataView(bytes);
  if (view.byteLength < 12 || view.getUint16(0) !== 0xffd8) return [];
  for (let offset = 2; offset + 10 < view.byteLength;) {
    const marker = view.getUint16(offset);
    if (marker === 0xffda || marker === 0xffd9 || marker < 0xff00) break;
    const length = view.getUint16(offset + 2);
    if (length < 2 || offset + 2 + length > view.byteLength) break;
    if (marker === 0xffe1 && view.getUint32(offset + 4) === 0x45786966 && view.getUint16(offset + 8) === 0) {
      const start = offset + 10, end = offset + 2 + length;
      if (start + 8 > end) return [];
      const order = view.getUint16(start);
      if (order !== 0x4949 && order !== 0x4d4d) return [];
      const little = order === 0x4949;
      const pointer = start + view.getUint32(start + 4,little);
      if (pointer < start || pointer + 2 > end) return [];
      const count = view.getUint16(pointer,little);
      const names:Record<number,string> = {271:"Camera make",272:"Camera model",305:"Software",306:"Date and time",274:"Orientation"};
      const readings:string[]=[];
      for(let i=0;i<count;i++){
        const entry=pointer+2+i*12;
        if(entry+12>end)break;
        const tag=view.getUint16(entry,little);
        if(!Object.hasOwn(names,tag))continue;
        const type=view.getUint16(entry+2,little), amount=view.getUint32(entry+4,little);
        if(type===3&&amount===1)readings.push(names[tag]+": "+view.getUint16(entry+8,little));
        else if(type===2&&amount>1&&amount<=256){
          const at=amount<=4?entry+8:start+view.getUint32(entry+8,little);
          if(at>=start&&at+amount<=end)readings.push(names[tag]+": "+new TextDecoder().decode(new Uint8Array(bytes,at,amount)).replace(/\0+$/g,""));
        }
      }
      return readings;
    }
    offset+=2+length;
  }
  return [];
}

export const run: RunTool = async (step,data) => {
  const id:string=step.tool;
  if(id === "base64ToImage"){
    const input=requireText(data).trim();
    const found=/^data:(image\/(?:png|jpeg|webp|gif|bmp));base64,([\s\S]+)$/i.exec(input);
    if(!found)throw new Error("Paste a Base64 data URL for a PNG, JPEG, WebP, GIF, or BMP.");
    let decoded:string;
    try{decoded=atob(found[2]);}catch{throw new Error("Invalid Base64 image data.");}
    const type=found[1].toLowerCase();
    const file=new File([Uint8Array.from(decoded,letter=>letter.charCodeAt(0))],"decoded."+type.slice(6),{type});
    const image=await decodeImage(file);image.release();
    return {kind:"images",files:[file]};
  }
  const sources=requireFiles(data);
  if(id === "imageExif"){
    const reports=[];
    for(const file of sources){const fields=exif(await file.arrayBuffer());reports.push(file.name+"\n"+(fields.join("\n")||"No supported EXIF fields found."));}
    return {kind:"text",text:reports.join("\n\n")};
  }
  if(id === "imageBase64"){
    if(sources.length!==1||sources[0].size>740_000)throw new Error("Choose one image up to 740,000 bytes.");
    const image=await decodeImage(sources[0]);image.release();
    const bytes=new Uint8Array(await sources[0].arrayBuffer());
    let binary="";
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    const extension=sources[0].name.split(".").at(-1)?.toLowerCase().replace(/^jpg$/,"jpeg")??"png";
    return {kind:"text",text:"data:"+(sources[0].type||"image/"+extension)+";base64,"+btoa(binary)};
  }
  const images:Awaited<ReturnType<typeof decodeImage>>[]=[];
  try{
    for(const file of sources)images.push(await decodeImage(file));
    const first=images[0];
    const base=fileStem(sources[0].name);
    if(id === "imageGridSplit"){
      const columns=Number(step.options.columns),rows=Number(step.options.rows);
      if(columns*rows>24||first.width<columns||first.height<rows||images.length!==1)throw new Error("Choose one image large enough to split into up to 24 tiles.");
      const files=[];
      for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
        const left=Math.round(first.width*x/columns),right=Math.round(first.width*(x+1)/columns);
        const top=Math.round(first.height*y/rows),bottom=Math.round(first.height*(y+1)/rows);
        const {canvas,drawing}=surface(right-left,bottom-top);
        drawing.drawImage(first.image,left,top,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
        files.push(await png(canvas,base+"-"+(y+1)+"-"+(x+1)));
      }
      return {kind:"images",files};
    }
    if(id === "imageFaviconPack" || id === "imageAppIcons"){
      if(images.length!==1)throw new Error("Choose one image for the icon pack.");
      const sizes=id==="imageFaviconPack"?[16,32,48,180,192,512]:[48,72,96,144,192,256,512,1024];
      const files=[];
      for(const size of sizes){
        const {canvas,drawing}=surface(size,size);fit(drawing,first,0,0,size,size);
        files.push(await png(canvas,(id==="imageFaviconPack"?"favicon":"icon")+"-"+size));
      }
      const {createZip}=await import("./file-tools");
      const zip=await createZip(files);
      return {kind:"files",files:[new File([zip],id==="imageFaviconPack"?"favicon-pack.zip":"app-icons.zip",{type:"application/zip"})]};
    }
    if(id === "imageGif"){
      const {GIFEncoder,quantize,applyPalette}=await import("gifenc");
      const scale=Math.min(1,Number(step.options.width)/Math.max(first.width,first.height));
      const {canvas,drawing}=surface(Math.max(1,Math.round(first.width*scale)),Math.max(1,Math.round(first.height*scale)));
      const encoder=GIFEncoder();
      for(const image of images){
        drawing.fillStyle="#ffffff";drawing.fillRect(0,0,canvas.width,canvas.height);
        fit(drawing,image,0,0,canvas.width,canvas.height);
        const pixels=drawing.getImageData(0,0,canvas.width,canvas.height).data;
        const palette=quantize(pixels,256);
        encoder.writeFrame(applyPalette(pixels,palette),canvas.width,canvas.height,{palette,delay:Number(step.options.delay),repeat:0});
      }
      encoder.finish();
      return {kind:"images",files:[new File([new Uint8Array(encoder.bytes())],base+".gif",{type:"image/gif"})]};
    }
    if(id === "imageWatermarkImage"){
      if(images.length!==2)throw new Error("Choose the original image first and the watermark image second.");
      const mark=images[1];
      const {canvas,drawing}=surface(first.width,first.height);
      drawing.drawImage(first.image,0,0);
      const side=Math.max(1,Math.round(Math.min(first.width,first.height)*.27));
      const inset=Math.min(12,Math.floor(side/4));
      drawing.globalAlpha=Number(step.options.opacity)/100;
      fit(drawing,mark,Math.max(0,first.width-side-inset),Math.max(0,first.height-side-inset),side,side);
      return {kind:"images",files:[await png(canvas,base+"-watermarked")]};
    }
    if(id === "imageStitchHorizontal" || id === "imageStitchVertical"){
      const horizontal=id==="imageStitchHorizontal";
      const width=horizontal?images.reduce((total,im)=>total+im.width,0):Math.max(...images.map(im=>im.width));
      const height=horizontal?Math.max(...images.map(im=>im.height)):images.reduce((total,im)=>total+im.height,0);
      const {canvas,drawing}=surface(width,height);
      let offset=0;
      for(const image of images){drawing.drawImage(image.image,horizontal?offset:0,horizontal?0:offset);offset+=horizontal?image.width:image.height;}
      return {kind:"images",files:[await png(canvas,base+"-stitched")]};
    }
    if(id !== "imageCollage" && id !== "imageSprite")throw new Error("Choose an image composition tool.");
    const columns=Number(step.options.columns),tile=Number(step.options.tile);
    const rows=Math.ceil(images.length/columns);
    const margin=id==="imageCollage"?12:0;
    const {canvas,drawing}=surface(columns*(tile+margin)+margin,rows*(tile+margin)+margin);
    if(margin){drawing.fillStyle="#ffffff";drawing.fillRect(0,0,canvas.width,canvas.height);}
    for(const [i,image] of images.entries())fit(drawing,image,margin+i%columns*(tile+margin),margin+Math.floor(i/columns)*(tile+margin),tile,tile,id==="imageCollage");
    return {kind:"images",files:[await png(canvas,base+(margin?"-collage":"-sprites"))]};
  }finally{for(const image of images)image.release();}
};
