const key = "morphkit-files-processed";

export function filesProcessed() {
  try {
    const value = Number(localStorage.getItem(key) ?? 0);
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  } catch { return 0; }
}

export function countFilesProcessed(count: number) {
  if (!count) return;
  try {
    localStorage.setItem(key, String(filesProcessed() + count));
    window.dispatchEvent(new Event(key));
  } catch { /* Storage may be disabled. */ }
}

export const fileTotalEvent = key;
