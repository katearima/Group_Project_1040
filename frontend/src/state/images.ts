/**
 * Shrinks a chosen image file in the browser before upload, so photos stay well under the
 * server's 350 KB limit. Always produces a JPEG data URL; EXIF orientation is applied.
 */

/** Decoded bytes of a base64 data URL. */
export function dataUrlBytes(dataUrl: string): number {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  return Math.floor((base64.length * 3) / 4);
}

export interface ResizeOptions {
  /** Longest side in pixels (the side of the square when `square`). */
  maxSide: number;
  /** Center-crop to a square first (profile photos). */
  square?: boolean;
  /** Largest decoded size to aim for; quality steps down until it fits. */
  maxBytes: number;
}

export async function resizeImage(file: File, { maxSide, square = false, maxBytes }: ResizeOptions): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("That image couldn't be opened. Try a JPEG or PNG.");
  }
  const side = square ? Math.min(bitmap.width, bitmap.height) : 0;
  const sx = square ? (bitmap.width - side) / 2 : 0;
  const sy = square ? (bitmap.height - side) / 2 : 0;
  const sw = square ? side : bitmap.width;
  const sh = square ? side : bitmap.height;
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const context = canvas.getContext("2d")!;
  // JPEG has no transparency: paint transparent areas white rather than black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.86, 0.78, 0.7, 0.6, 0.5, 0.4]) {
    const url = canvas.toDataURL("image/jpeg", quality);
    if (dataUrlBytes(url) <= maxBytes) return url;
  }
  throw new Error("That image is too detailed to shrink enough. Try another one.");
}
