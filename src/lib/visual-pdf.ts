import {
  degrees, PDFCheckBox, PDFDocument, PDFDropdown, PDFName, PDFOptionList,
  PDFRadioGroup, PDFTextField,
} from "pdf-lib";
import type { Box } from "./visual-edit";

export type Entry = { name: string; original: string; value: string } & (
  { type: "text"; multiline: boolean; limit: number } |
  { type: "check" } |
  { type: "choice"; choices: string[] }
);
export type Overlay = {
  page: number;
  label: string;
  source: string;
  box: Box;
  placement: Box;
};

export async function readEntries(file: File) {
  const doc = await PDFDocument.load(await file.arrayBuffer(), {updateMetadata:false});
  if (doc.catalog.AcroForm()?.has(PDFName.of("XFA"))) throw new Error("This editor supports AcroForm PDFs only. Use a copy without XFA fields.");
  const entries: Entry[] = [];
  const fields = doc.getForm().getFields();
  if (fields.length > 500) throw new Error("Use a document with at most 500 form fields.");
  for (const field of fields) {
    if (field.isReadOnly()) continue;
    const name = field.getName();
    if (field instanceof PDFTextField && !field.isPassword() && !field.isFileSelector()) {
      const value = field.getText() ?? "";
      entries.push({name, type:"text", value, original:value, multiline:field.isMultiline(), limit:field.getMaxLength() ?? 20_000});
    } else if (field instanceof PDFCheckBox) {
      const value = field.isChecked() ? "yes" : "";
      entries.push({name, type:"check", value, original:value});
    } else if (field instanceof PDFRadioGroup || (field instanceof PDFDropdown || field instanceof PDFOptionList) && !field.isMultiselect()) {
      const value = field instanceof PDFRadioGroup ? field.getSelected() ?? "" : field.getSelected()[0] ?? "";
      entries.push({name, type:"choice", value, original:value, choices:field.getOptions()});
    }
  }
  return entries;
}

export async function exportPdf(file: File, entries: Entry[], overlays: Overlay[]) {
  const pdf = await PDFDocument.load(await file.arrayBuffer(), {updateMetadata:false});
  const changed = entries.filter(f => f.value !== f.original);
  if (changed.length) {
    const form = pdf.getForm();
    for (const { name, value } of changed) {
      const field = form.getField(name);
      if (field instanceof PDFTextField) field.setText(value);
      else if (field instanceof PDFCheckBox) value ? field.check() : field.uncheck();
      else if (field instanceof PDFDropdown || field instanceof PDFOptionList || field instanceof PDFRadioGroup)
        value ? field.select(value) : field.clear();
    }
    try { form.updateFieldAppearances(); }
    catch { throw new Error("This form could not be rendered. Try Western European characters in the editable fields."); }
  }
  const images = new Map<string, Awaited<ReturnType<typeof pdf.embedPng>>>();
  for (const overlay of overlays) {
    const page = pdf.getPage(overlay.page - 1);
    const image = images.get(overlay.source) ?? await pdf.embedPng(overlay.source);
    images.set(overlay.source, image);
    page.drawImage(image, {...overlay.placement, rotate:degrees(page.getRotation().angle)});
  }
  return new File([new Uint8Array(await pdf.save({updateFieldAppearances:false}))],
    file.name.replace(/\.pdf$/i,"") + "-studio.pdf", {type:"application/pdf"});
}
