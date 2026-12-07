import type { BackgroundRemovalPipeline } from "@huggingface/transformers";
import type { FaceDetector } from "@mediapipe/tasks-vision";
import { decodeImage, exportImage, fileStem, surface } from "./image-tools";

function asset(path: string) {
  return new URL(path, self.location.origin).href;
}

let mode: "webgpu" | "wasm" = "webgpu";
let maskModel: Promise<BackgroundRemovalPipeline> | undefined;

async function loadMask(device: "webgpu" | "wasm") {
  const { env, pipeline } = await import(/* webpackChunkName: "heavy-transformers" */ "@huggingface/transformers");
  env.localModelPath = asset("/models/");
  env.allowRemoteModels = false;
  const wasm = env.backends.onnx.wasm;
  if (wasm) {
    wasm.wasmPaths = asset("/runtime/ort/");
    wasm.numThreads = 1;
  }
  return pipeline("background-removal", "modnet", { device, dtype: "q8", local_files_only: true });
}

async function cutout(file: File) {
  try {
    maskModel ??= loadMask(mode);
    const mask = await maskModel;
    const [image] = await mask(file);
    const blob: Blob = await image.toBlob("image/png");
    return new File([blob], fileStem(file.name) + "-cutout.png", { type: "image/png" });
  } catch (error) {
    maskModel = undefined;
    if (mode !== "webgpu") throw error;
    mode = "wasm";
    return cutout(file);
  }
}

export async function removeBackground(file: File) {
  const source = await decodeImage(file);
  try {
    if (source.width * source.height > 16_000_000) {
      throw new Error("Resize images to 16 megapixels or less before removing the background.");
    }
  } finally {
    source.release();
  }
  return cutout(file);
}

let faceModel: Promise<FaceDetector> | undefined;

async function loadFaceDetector() {
  const { FaceDetector, FilesetResolver } = await import(/* webpackChunkName: "heavy-face" */ "@mediapipe/tasks-vision");
  const vision = await FilesetResolver.forVisionTasks(asset("/runtime/vision"));
  return FaceDetector.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
      delegate: "CPU",
    },
    runningMode: "IMAGE",
    minDetectionConfidence: 0.50,
  });
}

export async function blurFaces(file: File, strength: number) {
  faceModel ??= loadFaceDetector().catch((error: unknown) => { faceModel = undefined; throw error; });
  const detector = await faceModel;
  const decoded = await decodeImage(file);
  try {
    const scan = document.createElement("canvas");
    const scale = Math.min(1, 960 / Math.max(decoded.width, decoded.height));
    scan.width = Math.max(1, Math.round(decoded.width * scale));
    scan.height = Math.max(1, Math.round(decoded.height * scale));
    const scanContext = scan.getContext("2d");
    if (!scanContext) throw new Error("This browser could not prepare the image for face detection.");
    scanContext.drawImage(decoded.image, 0, 0, scan.width, scan.height);
    const faces = detector.detect(scan).detections.flatMap((detection) => detection.boundingBox ?? []);
    if (!faces.length) throw new Error("No faces were detected. Check the image and try a clearer portrait.");
    const { canvas, drawing } = surface(decoded.width, decoded.height);
    drawing.drawImage(decoded.image, 0, 0);
    for (const box of faces) {
      const width = box.width / scale;
      const height = box.height / scale;
      drawing.save();
      drawing.beginPath();
      drawing.rect(box.originX / scale - width * .18, box.originY / scale - height * .18, width * 1.36, height * 1.36);
      drawing.clip();
      drawing.filter = "blur(" + Math.max(strength, Math.round(width / 16)) + "px)";
      drawing.drawImage(decoded.image, 0, 0);
      drawing.restore();
    }
    return new File([await exportImage(canvas, "image/png", 1)], fileStem(file.name) + "-blurred.png", { type: "image/png" });
  } finally {
    decoded.release();
  }
}
