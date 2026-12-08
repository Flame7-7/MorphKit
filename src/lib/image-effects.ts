import { decodeImage, exportImage, fileStem, surface } from "./image-tools";
import { requireFiles, type Options, type RunTool } from "../tools/types";

type Drawing = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Decoded = Awaited<ReturnType<typeof decodeImage>>;
export const png = async (canvas: HTMLCanvasElement | OffscreenCanvas, name: string) =>
  new File([await exportImage(canvas, "image/png", 1)], name + ".png", {type:"image/png"});
const safeColor = (value: unknown) => {
  if (typeof value !== "string" || !/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value)) throw new Error("Enter a HEX color such as #335577.");
  return value;
};

function fit(drawing: Drawing, image: Decoded, x:number,y:number,width:number,height:number, cover = false) {
  const scale = (cover ? Math.max : Math.min)(width/image.width,height/image.height);
  const w = image.width * scale, h = image.height * scale;
  drawing.save();
  drawing.beginPath();
  drawing.rect(x,y,width,height);
  drawing.clip();
  drawing.drawImage(image.image,x+(width-w)/2,y+(height-h)/2,w,h);
  drawing.restore();
}

const sizes: Record<string, [number, number]> = { "Instagram square": [1080,1080], "Instagram story": [1080,1920],
  "YouTube thumbnail": [1280,720], "Open Graph": [1200,630], "A4 portrait": [1240,1754], "Favicon": [32,32] };

function pixelFilter(id: string, pixels: ImageData, options: Options) {
  const {data,width,height} = pixels;
  const strength = Number(options.amount ?? 35);
  const radians = strength * Math.PI / 180;
  const cs = Math.cos(radians), sn = Math.sin(radians);
  const levels = Math.max(2,Number(options.levels ?? 5));
  const step = 255 / (levels-1);
  let low = 255, high = 0;
  const gray = (i:number) => .2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
  const kernels: Record<string,number[]> = {
    imageSharpen:[0,-1,0,-1,5,-1,0,-1,0],
    imageEmboss:[-2,-1,0,-1,1,1,0,1,2],
    imageEdges:[-1,-1,-1,-1,8,-1,-1,-1,-1],
  };
  const kernel = kernels[id];
  const original = kernel ? new Uint8ClampedArray(data) : data;
  if (id === "imageAutoContrast") {
    for (let i=0;i<data.length;i+=4) if (data[i+3]) { const value=gray(i); low=Math.min(low,value); high=Math.max(high,value); }
  }
  for (let y=0; y<height; y++) {
    for (let x=0; x<width; x++) {
      const i=(y*width+x)*4;
      if (!data[i+3]) continue;
      const luma=gray(i);
      const [r,g,b]=[data[i],data[i+1],data[i+2]];
      if (kernel) {
        for (let channel=0;channel<3;channel++) {
          let value = id === "imageEmboss" ? 128 : 0;
          for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++) {
            const px=Math.max(0,Math.min(width-1,x+dx)), py=Math.max(0,Math.min(height-1,y+dy));
            value+=original[(py*width+px)*4+channel]*kernel[(dy+1)*3+dx+1];
          }
          data[i+channel]=value;
        }
      } else if (id === "imageThreshold") {
        data[i]=data[i+1]=data[i+2]= luma >= strength ? 255 : 0;
      } else if (id === "imageDuotone") {
        data[i]=24+.85*luma; data[i+1]=16+.63*luma; data[i+2]=56+.62*luma;
      } else if (id === "imageHue") {
        data[i]=(.213+.787*cs-.213*sn)*r+(.715-.715*cs-.715*sn)*g+(.072-.072*cs+.928*sn)*b;
        data[i+1]=(.213-.213*cs+.143*sn)*r+(.715+.285*cs+.14*sn)*g+(.072-.072*cs-.283*sn)*b;
        data[i+2]=(.213-.213*cs-.787*sn)*r+(.715-.715*cs+.715*sn)*g+(.072+.928*cs+.072*sn)*b;
      } else {
        const change = (value:number) => {
          if (id === "imageSaturation") return luma + (value - luma) * (1 + strength / 100);
          if (id === "imagePosterize") return Math.round(value / step) * step;
          if (id === "imageAutoContrast" && high > low) return (value-low) * 255 / (high-low);
          if (id === "imageVignette") return value * (1 - strength / 100 * Math.min(1, Math.hypot((x-width/2)/(width/2),(y-height/2)/(height/2)) ** 2));
          if (id === "imageGrain") return value + (Math.random()-.5)*strength;
          return value;
        };
        data[i]=change(r); data[i+1]=change(g); data[i+2]=change(b);
      }
    }
  }
}

function bitmap(canvas: HTMLCanvasElement | OffscreenCanvas, drawing: Drawing, name: string) {
  const {width,height}=canvas;
  const stride=Math.ceil(width*3/4)*4;
  const buffer=new ArrayBuffer(54+stride*height);
  const header=new DataView(buffer);
  header.setUint16(0,0x4d42,true); header.setUint32(2,buffer.byteLength,true); header.setUint32(10,54,true);
  header.setUint32(14,40,true); header.setInt32(18,width,true); header.setInt32(22,height,true);
  header.setUint16(26,1,true); header.setUint16(28,24,true); header.setUint32(34,stride*height,true);
  const input=drawing.getImageData(0,0,width,height).data, output=new Uint8Array(buffer);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    const src=(y*width+x)*4, dst=54+(height-y-1)*stride+x*3;
    output[dst]=input[src+2]; output[dst+1]=input[src+1]; output[dst+2]=input[src];
  }
  return new File([buffer], name+".bmp", {type:"image/bmp"});
}

const pixelNames = new Set(["imageSaturation","imageHue","imageSharpen","imageVignette","imageGrain","imageDuotone","imagePosterize","imageThreshold","imageEmboss","imageEdges","imageAutoContrast"]);
async function transform(file: File, image: Decoded, id: string, options: Options) {
  const padding=Number(options.padding ?? 24);
  const defaultName=fileStem(file.name);
  if (id === "imageTrimAlpha") {
    const {canvas,drawing}=surface(image.width,image.height);
    drawing.drawImage(image.image,0,0);
    const pixels=drawing.getImageData(0,0,canvas.width,canvas.height).data;
    let left=canvas.width,top=canvas.height,right=-1,bottom=-1;
    for(let y=0;y<canvas.height;y++) for(let x=0;x<canvas.width;x++) {
      if (!pixels[(y*canvas.width+x)*4+3]) continue;
      left=Math.min(left,x); right=Math.max(right,x); top=Math.min(top,y); bottom=Math.max(bottom,y);
    }
    if (right < 0) throw new Error("This image is fully transparent.");
    const cut=surface(right-left+1,bottom-top+1);
    cut.drawing.drawImage(image.image,left,top,cut.canvas.width,cut.canvas.height,0,0,cut.canvas.width,cut.canvas.height);
    return png(cut.canvas,defaultName+"-trimmed");
  }
  if (id === "imagePreset" || id === "imageCanvas") {
    const [width,height] = id === "imagePreset" ? sizes[String(options.preset)] : [Number(options.width),Number(options.height)];
    const {canvas,drawing}=surface(width,height);
    fit(drawing,image,0,0,width,height,options.fit === "cover");
    return png(canvas,defaultName+"-sized");
  }
  if (id === "imageUpscale2x" || id === "imageThumbnail") {
    const scale=id === "imageUpscale2x" ? 2 : Math.min(1,Number(options.edge)/Math.max(image.width,image.height));
    const {canvas,drawing}=surface(Math.max(1,Math.round(image.width*scale)),Math.max(1,Math.round(image.height*scale)));
    drawing.imageSmoothingQuality="high";
    drawing.drawImage(image.image,0,0,canvas.width,canvas.height);
    return png(canvas,defaultName+(id === "imageUpscale2x" ? "-2x" : "-thumbnail"));
  }
  const frame = ["imageBorder","imagePadding","imageShadow","imageScreenshot","imageDevice"].includes(id);
  const amount = frame ? padding : 0;
  const caption = id === "imageCaption" ? Math.max(25,Math.round(image.height*.15)) : 0;
  const {canvas,drawing} = surface(image.width+amount*2,image.height+amount*2+caption);
  drawing.imageSmoothingQuality = "high";
  if (id === "imageBackgroundFill" || id === "imageBorder" || id === "imagePadding" || id === "imageJpeg" || id === "imageBmp") {
    drawing.fillStyle = id === "imageJpeg" || id === "imageBmp" ? "#ffffff" : safeColor(options.color);
    drawing.fillRect(0,0,canvas.width,canvas.height);
  }
  if (id === "imageScreenshot") {
    const gradient = drawing.createLinearGradient(0,0,canvas.width,canvas.height);
    gradient.addColorStop(0,"#4462ac"); gradient.addColorStop(1,"#a071a4");
    drawing.fillStyle=gradient; drawing.fillRect(0,0,canvas.width,canvas.height);
  }
  if (id === "imageDevice") {
    drawing.fillStyle="#15181c";
    drawing.beginPath(); drawing.roundRect(0,0,canvas.width,canvas.height,Math.min(amount,28)); drawing.fill();
  }
  if (id === "imageShadow" || id === "imageScreenshot") {
    drawing.shadowColor="rgba(0,0,0,.5)"; drawing.shadowBlur=Math.max(6,amount*.4); drawing.shadowOffsetY=Math.round(amount*.16);
    drawing.fillStyle="#ffffff"; drawing.beginPath(); drawing.roundRect(amount,amount,image.width,image.height,Math.min(16,image.width/2,image.height/2)); drawing.fill();
    drawing.shadowColor="transparent";
    drawing.clip();
  }
  drawing.drawImage(image.image,amount,amount);
  if (pixelNames.has(id)) {
    const pixels=drawing.getImageData(0,0,canvas.width,canvas.height);
    pixelFilter(id,pixels,options); drawing.putImageData(pixels,0,0);
  }
  if (id === "imageCaption" || id === "imageMeme") {
    if(caption){drawing.fillStyle="#17191d";drawing.fillRect(0,image.height,canvas.width,caption);}
    const size=Math.max(10,Math.round((caption || image.width*.16)*.55));
    drawing.font="700 "+size+"px sans-serif"; drawing.textAlign="center"; drawing.textBaseline="middle";
    drawing.fillStyle="#ffffff";
    const y=caption ? image.height+caption/2 : image.height*.15;
    if(!caption){drawing.lineWidth=Math.max(2,size*.1);drawing.strokeStyle="#111111";drawing.strokeText(String(options.text),canvas.width/2,y,canvas.width*.94);}
    drawing.fillText(String(options.text),canvas.width/2,y,canvas.width*.94);
  }
  if (id === "imageBmp") return bitmap(canvas,drawing,defaultName);
  if (id === "imageJpeg") return new File([await exportImage(canvas,"image/jpeg",Number(options.quality)/100)],defaultName+".jpg",{type:"image/jpeg"});
  if (id === "imageWebp") return new File([await exportImage(canvas,"image/webp",Number(options.quality)/100)],defaultName+".webp",{type:"image/webp"});
  return png(canvas,defaultName+"-"+id.replace(/^image/,"").toLowerCase());
}

export const run: RunTool = async (step,data) => {
  const files:File[]=[];
  const info:string[]=[];
  const id: string = step.tool;
  for(const file of requireFiles(data)){
    const image=await decodeImage(file);
    try {
      if (id === "imageInfo") info.push(file.name+"\n"+image.width+" × "+image.height+" pixels\n"+file.size+" bytes\n"+(file.type||"Unknown format"));
      else if (id === "imageAscii" || id === "imageQrRead") {
        const width = id === "imageAscii" ? Number(step.options.width) : Math.min(1600,image.width);
        const height = Math.max(1,Math.round(width*image.height/image.width*(id === "imageAscii" ? .48 : 1)));
        const {canvas,drawing}=surface(width,height);
        drawing.fillStyle="#ffffff";drawing.fillRect(0,0,canvas.width,canvas.height);
        drawing.drawImage(image.image,0,0,width,height);
        const pixels=drawing.getImageData(0,0,width,height).data;
        if(id === "imageQrRead"){
          const decode=(await import("jsqr")).default;
          const code=decode(pixels,width,height);
          if(!code)throw new Error("No readable QR code in "+file.name+".");
          info.push(code.data);
        }else{
          const chars="@%#*+=-:. ";
          const lines=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>{
            const i=(y*width+x)*4;
            const gray=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
            return chars[Math.min(chars.length-1,Math.floor(gray*chars.length/256))];
          }).join(""));
          info.push(lines.join("\n"));
        }
      } else files.push(await transform(file,image,id,step.options));
    } finally {image.release();}
  }
  return info.length ? {kind:"text",text:info.join("\n\n")} : {kind:"images",files};
};

export { fit };
