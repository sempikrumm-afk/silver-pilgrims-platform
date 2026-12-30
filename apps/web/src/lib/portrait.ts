import { ALLOWED_IMAGE_MIME_TYPES, MAX_PORTRAIT_BYTES } from "@silver-pilgrims/domain";

export const MAX_PORTRAIT_SOURCE_BYTES = 10 * 1024 * 1024; // Accept up to 10 MB input and compress client-side
export const PORTRAIT_MAX_DIM = 512;

export interface PreparedPortrait {
  file: File;
  previewUrl: string;
  originalBytes: number;
  outputBytes: number;
  width: number;
  height: number;
  wasCompressed: boolean;
}

function loadBitmap(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode image. Use PNG, JPEG, or WebP (HEIC files must be converted first)."));
    };
    img.src = url;
  });
}

/**
 * Validates, resizes (max 512px), and compresses a hero portrait client-side so
 * large phone photos upload cleanly and stay well within Supabase Free tier limits.
 */
export async function preparePortraitFile(rawFile: File): Promise<PreparedPortrait> {
  const mime = rawFile.type.toLowerCase();
  if (mime === "image/heic" || mime === "image/heif" || /\.heic$/i.test(rawFile.name)) {
    throw new Error("HEIC photos are not supported by all browsers. Export or convert to PNG, JPEG, or WebP first.");
  }
  if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime)) {
    throw new Error("Unsupported image format. Choose a PNG, JPEG, or WebP file.");
  }
  if (rawFile.size <= 0) {
    throw new Error("The selected image file is empty.");
  }
  if (rawFile.size > MAX_PORTRAIT_SOURCE_BYTES) {
    throw new Error("Portrait source image must be 10 MB or smaller.");
  }

  const img = await loadBitmap(rawFile);
  const srcW = img.naturalWidth || 1;
  const srcH = img.naturalHeight || 1;
  const needsResize = srcW > PORTRAIT_MAX_DIM || srcH > PORTRAIT_MAX_DIM;
  const needsCompress = rawFile.size > MAX_PORTRAIT_BYTES;

  if (!needsResize && !needsCompress) {
    return {
      file: rawFile,
      previewUrl: URL.createObjectURL(rawFile),
      originalBytes: rawFile.size,
      outputBytes: rawFile.size,
      width: srcW,
      height: srcH,
      wasCompressed: false,
    };
  }

  const scale = Math.min(1, PORTRAIT_MAX_DIM / Math.max(srcW, srcH));
  const outW = Math.max(1, Math.round(srcW * scale));
  const outH = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas image compression is unavailable in this browser.");
  ctx.drawImage(img, 0, 0, outW, outH);

  // Prefer WebP for smaller portrait payloads; fallback to JPEG.
  const outType = "image/webp";
  let blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, outType, 0.86));
  if (!blob || blob.size > MAX_PORTRAIT_BYTES) {
    blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.82));
  }
  if (!blob) throw new Error("Could not compress portrait image.");
  if (blob.size > MAX_PORTRAIT_BYTES) {
    throw new Error("Portrait is still over 2 MB after compression. Choose a simpler or smaller image.");
  }

  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const baseName = rawFile.name.replace(/\.[^.]+$/, "") || "portrait";
  const outFile = new File([blob], `${baseName}.${ext}`, { type: blob.type });

  return {
    file: outFile,
    previewUrl: URL.createObjectURL(outFile),
    originalBytes: rawFile.size,
    outputBytes: outFile.size,
    width: outW,
    height: outH,
    wasCompressed: true,
  };
}
