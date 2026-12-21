import { FALLBACK_JPEG_QUALITY, targetSize, UPLOAD_MAX_EDGE, UPLOAD_QUALITY } from "./images";

/** Shrinks a photo in the browser (long edge ≤ 1440px) and re-encodes it as WebP before upload. */
export async function resizeToWebp(file: File, maxEdge = UPLOAD_MAX_EDGE, quality = UPLOAD_QUALITY): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = targetSize(bitmap.width, bitmap.height, maxEdge);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser cannot resize images.");
    ctx.drawImage(bitmap, 0, 0, width, height);
    const encode = (type: string, q: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, q));
    let blob = await encode("image/webp", quality);
    // Safari cannot encode WebP and quietly hands back a PNG (about 3 MB a photo). JPEG is light and works everywhere.
    if (blob && blob.type !== "image/webp") blob = await encode("image/jpeg", FALLBACK_JPEG_QUALITY);
    if (!blob) throw new Error("This browser could not convert the photo.");
    return { blob, width, height };
  } finally {
    bitmap.close();
  }
}
