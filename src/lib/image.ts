import type { Photo } from "./types";
import { newId } from "./id";

const MAX_EDGE = 1200;
const QUALITY = 0.8;

function encode(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Could not encode image")),
      type,
      QUALITY,
    );
  });
}

export async function compressImage(file: File): Promise<Photo> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");

  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  let blob = await encode(canvas, "image/webp");
  if (blob.type !== "image/webp") blob = await encode(canvas, "image/jpeg");

  return { id: newId(), blob, width, height, bytes: blob.size };
}
