/**
 * Resize a Cloudinary image to the size it is actually shown at.
 *
 * Cards were loading original uploads (1.5–3 MB PNGs) for 300 px thumbnails.
 * `cld(url, 640)` → .../upload/f_auto,q_auto,c_limit,w_640/... (AVIF/WebP, never upscaled).
 * Non-Cloudinary URLs are returned unchanged.
 */
export function cld(url: string | undefined | null, width: number): string {
  if (!url) return "";
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${Math.round(width)}/`);
}

/** 1200×630 JPEG crop for Open Graph / Twitter cards (small enough for WhatsApp previews). */
export function ogImage(url: string | undefined | null): string {
  if (!url) return "";
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", "/upload/c_fill,w_1200,h_630,g_auto,f_jpg,q_80/");
}
