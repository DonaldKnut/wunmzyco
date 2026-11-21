/**
 * Shared image-upload rules for the file picker (client) and Cloudinary
 * validation (server). Keep raster formats only — SVG is excluded (XSS risk).
 */

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/bmp",
  "image/tiff",
  "image/heic",
  "image/heif",
]);

/** Human-readable list for toasts / API errors. */
export const IMAGE_FORMATS_LABEL =
  "JPEG, PNG, WebP, GIF, AVIF, BMP, TIFF, or HEIC/HEIF";

/**
 * Broad picker accept list. Extensions help when the OS reports empty MIME
 * (common for HEIC from iPhone Photos).
 */
export const IMAGE_FILE_ACCEPT = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/bmp",
  "image/tiff",
  "image/heic",
  "image/heif",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".avif",
  ".bmp",
  ".tif",
  ".tiff",
  ".heic",
  ".heif",
].join(",");

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif|bmp|tiff?|heic|heif)$/i;

/** Normalize browser aliases to the canonical MIME we sniff/allow. */
export function normalizeImageMime(type: string): string {
  const t = type.trim().toLowerCase();
  if (t === "image/jpg") return "image/jpeg";
  if (t === "image/tif") return "image/tiff";
  if (t === "image/x-ms-bmp" || t === "image/x-bmp") return "image/bmp";
  return t;
}

/**
 * Client-side prefilter. Prefer sending ambiguous files to the server —
 * iOS often leaves `file.type` empty for HEIC.
 */
export function isLikelyImageFile(file: File): boolean {
  if (file.type) {
    const mime = normalizeImageMime(file.type);
    if (mime.startsWith("image/") && mime !== "image/svg+xml") return true;
  }
  return IMAGE_EXT_RE.test(file.name);
}
