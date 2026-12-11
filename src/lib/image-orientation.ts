function readTiff(view: DataView, start: number, end: number) {
  if (start + 8 > end) return 1;
  const order = view.getUint16(start);
  if (order !== 0x4949 && order !== 0x4d4d) return 1;
  const little = order === 0x4949;
  if (view.getUint16(start + 2, little) !== 42) return 1;
  const directory = start + view.getUint32(start + 4, little);
  if (directory < start + 8 || directory + 2 > end) return 1;
  const count = view.getUint16(directory, little);
  for (let index = 0, entry = directory + 2; index < count && entry + 12 <= end; index++, entry += 12) {
    if (view.getUint16(entry, little) !== 0x0112 || view.getUint16(entry + 2, little) !== 3 ||
      view.getUint32(entry + 4, little) !== 1) continue;
    const orientation = view.getUint16(entry + 8, little);
    return orientation >= 1 && orientation <= 8 ? orientation : 1;
  }
  return 1;
}

export function imageOrientation(bytes: Uint8Array, jpeg: boolean) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (!jpeg) {
    for (let cursor = 8; cursor + 12 <= bytes.length;) {
      const length = view.getUint32(cursor);
      const end = cursor + 8 + length;
      if (end + 4 > bytes.length) break;
      if (view.getUint32(cursor + 4) === 0x65584966) return readTiff(view, cursor + 8, end);
      cursor = end + 4;
    }
    return 1;
  }
  for (let cursor = 2; cursor + 4 <= bytes.length && bytes[cursor] === 0xff;) {
    const marker = bytes[cursor + 1];
    if (marker === 0xff) { cursor++; continue; }
    if (marker === 0xda || marker === 0xd9) break;
    const length = view.getUint16(cursor + 2);
    const end = cursor + 2 + length;
    if (length < 2 || end > bytes.length) break;
    if (marker === 0xe1 && length >= 8 && view.getUint32(cursor + 4) === 0x45786966 &&
      view.getUint16(cursor + 8) === 0) return readTiff(view, cursor + 10, end);
    cursor = end;
  }
  return 1;
}

// PDF coordinates start at the bottom-left. Transposed EXIF values swap the page dimensions.
export function orientationMatrix(orientation: number, w: number, h: number): [number, number, number, number, number, number] {
  switch (orientation) {
    case 2: return [-1, 0, 0, 1, w, 0];
    case 3: return [-1, 0, 0, -1, w, h];
    case 4: return [1, 0, 0, -1, 0, h];
    case 5: return [0, -1, -1, 0, h, w];
    case 6: return [0, -1, 1, 0, 0, w];
    case 7: return [0, 1, 1, 0, 0, 0];
    case 8: return [0, 1, -1, 0, h, 0];
    default: return [1, 0, 0, 1, 0, 0];
  }
}
