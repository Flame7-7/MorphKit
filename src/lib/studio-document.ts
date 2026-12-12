import { marked } from "marked";

// Reconstruct only passive text and formatting. Nothing from the inert template
// (including URLs, inline styles or SVG) is attached to the active document.
const elements = new Set("h1 h2 h3 h4 h5 h6 p strong em b i code pre del blockquote ul ol li br hr table thead tbody tr td th".split(" "));
export function renderDocument(markdown: string) {
  const template = document.createElement("template");
  template.innerHTML = marked.parse(markdown, {async:false});
  const preview = document.createElement("article");
  let count = 0;
  function copy(node: Node, parent: HTMLElement, depth: number) {
    if (depth > 64 || ++count > 12000) throw new Error("This document is too complex for a live preview.");
    if (node.nodeType === Node.TEXT_NODE) {
      parent.append(document.createTextNode(node.textContent || ""));
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const source = node as Element;
      const name = source.localName;
      if (name === "img") { parent.append(document.createTextNode(source.getAttribute("alt") || "")); return; }
      if (["script","style","iframe","object","svg","math","template","noscript"].includes(name)) return;
      const destination = elements.has(name) ? document.createElement(name) : parent;
      if (parent !== destination) parent.append(destination);
      source.childNodes.forEach(child => copy(child,destination,depth+1));
    }
  }
  template.content.childNodes.forEach(node => copy(node,preview,0));
  const html = preview.innerHTML;
  for (const node of preview.querySelectorAll("p,h1,h2,h3,h4,h5,h6,li,br,pre,tr,td,th,hr")) {
    if (node.localName === "li") node.prepend("• ");
    node.after(node.localName === "td" || node.localName === "th" ? "\t" : "\n");
  }
  const text = (preview.textContent || "").trim().replace(/\n{3,}/g,"\n\n");
  return {html,text};
}

export async function textPdf(text: string) {
  const {PDFDocument, StandardFonts} = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const supported = new Set(font.getCharacterSet());
  let page = doc.addPage([595,842]), y = 795;
  const canvas = document.createElement("canvas");
  canvas.height = 48;
  canvas.width = 1000;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");
  ctx.font = "22px Inter, sans-serif";
  const encodable = (s:string) => Array.from(s).every(c => supported.has(c.codePointAt(0)!));
  const measure = (word:string) => Math.max(ctx.measureText(word).width/2,
    encodable(word) ? font.widthOfTextAtSize(word,11) : 0);
  async function draw(line: string) {
    if (y < 45) {
      if (doc.getPageCount() >= 80) throw new Error("Keep PDF exports to 80 pages or fewer.");
      page = doc.addPage([595,842]); y = 795;
    }
    if (line && encodable(line)) page.drawText(line,{x:47,y,font,size:11});
    else if (line && ctx) {
      // The built-in PDF fonts lack many scripts. Preserve those lines visually.
      ctx.clearRect(0,0,1000,48);
      ctx.fillText(line,0,33,1000);
      const image = await doc.embedPng(canvas.toDataURL());
      page.drawImage(image,{ x:47,y:y-7.5,width:500,height:24 });
    }
    y -= 18;
  }
  for (const paragraph of text.replaceAll("\t","    ").split(/\r?\n/)) {
    let line = "";
    for (const piece of paragraph.match(/\S+|\s+/gu) || []) {
      if (line && measure(line+piece) > 500) { await draw(line.trimEnd()); line = ""; }
      if (measure(piece) > 500) {
        for (const char of piece) {
          if (measure(line+char)>500 && line) { await draw(line); line = ""; }
          line += char;
        }
      } else if (line || piece.trim()) line += piece;
    }
    await draw(line);
  }
  return new Blob([new Uint8Array(await doc.save())],{type:"application/pdf"});
}
