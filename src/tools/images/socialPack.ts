import { defineTool, requireFiles, type RunTool } from "../types";

export const metadata = defineTool({
  id:"socialPack", title:"Social media pack", category:"Images",
  description:"Center crop each photo for square, portrait and story posts. Creates three JPEGs per image.",
  input:"images", output:"images", aliases:["Social media pack","Create three social sizes","Social crop pack"],
  keywords:["social","story","sizes","portrait"], fields:{
    width:{type:"number",label:"Feed width in pixels",min:64,max:2160,default:1080},
    quality:{type:"number",label:"JPEG quality (%)",min:1,max:100,default:90}
  },
  examples:[{prompt:"Social media pack"},{prompt:"Create three social sizes"},{prompt:"Social crop pack"}]
});

export const run:RunTool = async ({options},data,context) => {
  const { decodeImage, surface, exportImage, fileStem } = await import("../../lib/image-tools");
  const files:File[] = [];
  const inputs = requireFiles(data);
  if (inputs.length > 8) throw new Error("Use up to eight source photos per pack.");
  for (const file of inputs) {
    const decoded = await decodeImage(file);
    try {
      const width = Number(options.width);
      for (const [x,y] of [[1,1],[4,5],[9,16]]) {
        context?.signal?.throwIfAborted();
        const height = Math.round(width*y/x);
        const {drawing,canvas} = surface(width,height);
        const scale = Math.max(width/decoded.width,height/decoded.height);
        const w = decoded.width*scale, h = decoded.height*scale;
        drawing.fillStyle="#fff";
        drawing.fillRect(0,0,width,height);
        drawing.drawImage(decoded.image,(width-w)/2,(height-h)/2,w,h);
        const blob = await exportImage(canvas,"image/jpeg",Number(options.quality)/100);
        files.push(new File([blob],fileStem(file.name)+"-"+x+"x"+y+".jpg",{type:blob.type}));
      }
    } finally { decoded.release(); }
  }
  return {kind:"images",files};
};
