import { targetSize } from "./images";

/** Shrinks a photo in the browser (long edge ≤ maxEdge) and re-encodes it as WebP before upload. */
export async function resizeToWebp(file: File, maxEdge = 1600, quality = 0.8): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = targetSize(bitmap.width, bitmap.height, maxEdge);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser cannot resize images.");
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
    if (!blob) throw new Error("This browser could not convert the photo to WebP.");
    return { blob, width, height };
  } finally {
    bitmap.close();
  }
}
