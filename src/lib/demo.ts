export const demoCommand = "remove the background, crop to a square, compress to 200KB, then zip it";

export async function typeDemo(signal: AbortSignal, update: (value: string) => void) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update(demoCommand);
    return;
  }
  for (let length = 1; length <= demoCommand.length; length++) {
    signal.throwIfAborted();
    const last = demoCommand[length - 1];
    update(demoCommand.slice(0, length));
    const delay = last === "," ? 640 : last === " " ? 133 : 53 + (length * 13 % 27);
    await new Promise<void>((resolve) => window.setTimeout(resolve, delay));
  }
  signal.throwIfAborted();
}
