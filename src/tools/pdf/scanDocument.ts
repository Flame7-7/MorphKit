import { defineTool, requireFiles, type RunTool } from "../types";

export const metadata = defineTool({
  id:"scanDocument",title:"Scan document to searchable PDF",category:"PDF",
  description:"Straighten photographed pages and add a searchable English OCR layer. Review the result for recognition errors.",
  input:"images",output:"pdfs",execution:"page",aliases:["Scan document to PDF","Create searchable PDF","OCR photos to PDF"],
  keywords:["scan","searchable","document","OCR"],fields:{},
  examples:[{prompt:"Scan document to PDF"},{prompt:"Create searchable PDF"},{prompt:"OCR photos to PDF"}]
});

export const run:RunTool = async (_,data,context) => {
  const inputs = requireFiles(data);
  if (inputs.length>12) throw new Error("Scan up to twelve pages at once.");
  const {createOcr} = await import("../../lib/ocr-tools");
  const {PDFDocument} = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const worker = await createOcr();
  try {
    for (const [index,file] of inputs.entries()) {
      context?.signal?.throwIfAborted();
      context?.onProgress?.({progress:index/inputs.length,text:"Scanning page "+(index+1)});
      const {data:{pdf}} = await worker.recognize(file,{rotateAuto:true,pdfTitle:"Scanned document"},{pdf:true});
      if (!pdf?.length) throw new Error("Could not scan page "+(index+1));
      const source = await PDFDocument.load(new Uint8Array(pdf));
      const [page] = await doc.copyPages(source,[0]);
      doc.addPage(page);
    }
  } finally { await worker.terminate(); }
  return {kind:"pdfs",files:[new File([new Uint8Array(await doc.save())],"scan.pdf",{type:"application/pdf"})]};
};
