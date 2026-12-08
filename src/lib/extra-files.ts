import { unzipSync } from "fflate";
import { fileStem } from "./image-tools";
import { requireFiles, requireText, type RunTool } from "../tools/types";

const maxUnpacked = 60 * 1024 * 1024;
const mime: Record<string,string> = { txt: "text/plain", md: "text/markdown", json: "application/json", csv: "text/csv" };
const safeName = (value: string) => value.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").replace(/^[. ]+|[. ]+$/g, "") || "file";
const digest = async (file: File) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()))]
  .map((byte) => byte.toString(16).padStart(2,"0")).join("");

async function entries(file: File, extract: boolean) {
  let total = 0;
  let count = 0;
  const listing: string[] = [];
  const data = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter(entry) {
    if (entry.name.endsWith("/")) return false;
    count++;
    total += entry.originalSize;
    if (count > 1000 || extract && (count > 24 || total > maxUnpacked)) throw new Error("This ZIP exceeds the file count or extracted size limit.");
    listing.push(entry.name + "\t" + entry.originalSize + " B");
    return extract;
  } });
  return { data, listing };
}

export const run: RunTool = async (step, data) => {
  const id: string = step.tool;
  if (id === "textToFile") {
    const ext = String(step.options.extension);
    return { kind:"files", files:[new File([requireText(data)],safeName(String(step.options.name)) + "." + ext,{type:mime[ext]})] };
  }
  if (id === "convertLineEndings") {
    return {kind:"text",text:requireText(data).replace(/\r\n|\r|\n/g,step.options.mode === "CRLF" ? "\r\n" : "\n")};
  }
  if (id === "base64ToFile") {
    const input = requireText(data).replace(/\s+/g,"");
    let decoded: string;
    try { decoded = atob(input); } catch { throw new Error("Enter valid Base64."); }
    return {kind:"files",files:[new File([Uint8Array.from(decoded,(char)=>char.charCodeAt(0))],safeName(String(step.options.name)))]};
  }
  const files = requireFiles(data);
  switch (id) {
    case "fileUnzip":
    case "fileZipList": {
      let totalUnpacked=0;
      const names = new Set<string>();
      const unpacked: File[] = [];
      const listing: string[][] = [];
      for (const archive of files) {
        const result = await entries(archive, id === "fileUnzip");
        listing.push(result.listing);
        for (const [path, bytes] of Object.entries(result.data)) {
          const base = safeName(path.split(/[\\/]/).at(-1) ?? "");
          const stem = fileStem(base);
          const extension = base.slice(stem.length);
          let name = base, index = 2;
          while(names.has(name.toLowerCase())) name = stem + "-" + index++ + extension;
          names.add(name.toLowerCase());
          totalUnpacked += bytes.byteLength;
          if (unpacked.length >= 24 || totalUnpacked > maxUnpacked) throw new Error("Extract at most 24 files and 60 MiB.");
          unpacked.push(new File([new Uint8Array(bytes)], name));
        }
      }
      if (id === "fileZipList") return {kind:"text",text:listing.map((items)=>items.join("\n")).join("\n\n") || "No files in the ZIP"};
      if (!unpacked.length) throw new Error("The ZIP has no files.");
      return {kind:"files",files:unpacked};
    }
    case "batchRename": {
      const seen = new Set<string>();
      const renamed = files.map((file, index) => {
        const stem = fileStem(file.name);
        const ext = file.name.slice(stem.length);
        const generated = safeName(String(step.options.pattern).replace(/\{(n|name|date)\}/g, (_, key: string) =>
          key === "n" ? String(index+1) : key === "name" ? stem : new Date(file.lastModified).toISOString().slice(0,10)));
        let name = generated + ext;
        let suffix = 2;
        while (seen.has(name.toLowerCase())) name = generated + "-" + suffix++ + ext;
        seen.add(name.toLowerCase());
        return new File([file], name, {type:file.type,lastModified:file.lastModified});
      });
      return {kind:"files",files:renamed};
    }
    case "fileInfo": return {kind:"text",text:files.map((file)=>[file.name,file.size+" B",file.type||"Unknown media type"].join("\n")).join("\n\n")};
    case "hashFiles": {
      const hashes = [];
      for (const file of files) hashes.push(await digest(file) + "  " + file.name);
      return {kind:"text",text:hashes.join("\n")};
    }
    case "dedupeFiles": {
      const seen = new Set<string>();
      const unique = [];
      for (const file of files) {
        const hash = await digest(file);
        if (!seen.has(hash)) { seen.add(hash); unique.push(file); }
      }
      return {kind:"files",files:unique};
    }
    case "fileToBase64": {
      if (files.length !== 1 || files[0].size > 750000) throw new Error("Select one file up to 750,000 bytes.");
      const bytes = new Uint8Array(await files[0].arrayBuffer());
      let binary = "";
      for (let offset=0; offset < bytes.length; offset+=8192) binary += String.fromCharCode(...bytes.subarray(offset,offset+8192));
      return {kind:"text",text:btoa(binary)};
    }
    default: throw new Error("Choose a file operation.");
  }
};
