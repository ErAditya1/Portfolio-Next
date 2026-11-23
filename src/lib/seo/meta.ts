import type { Metadata } from "next";
import { OWNER_NAME } from "./site";
import { ogImage } from "@/lib/cloudinary-url";

/** Same handle the root layout derives from Site Settings (x.com/excited_adi). */
const TWITTER_HANDLE = "@excited_adi";

/**
 * Metadata for a public page with its own canonical (never inherit "/" from the root layout).
 * `title` goes through the root template ("%s · Aditya Kumar") unless `absolute` is set.
 */
export function pageMeta(opts: {
  title: string;
  description: string;
  path: string;
  absolute?: boolean;
  type?: "website" | "profile" | "article";
  images?: { url: string; width?: number; height?: number; alt?: string }[];
}): Metadata {
  const fullTitle = opts.absolute ? opts.title : `${opts.title} · ${OWNER_NAME}`;
  // A page-level openGraph object replaces the inherited one, so the generated card must be re-declared.
  // Cloudinary covers become 1200×630 JPEG crops: the right ratio for LinkedIn/X and small enough for WhatsApp.
  const images = opts.images
    ? opts.images.map((i) => (i.url.includes("res.cloudinary.com") ? { ...i, url: ogImage(i.url), width: 1200, height: 630 } : i))
    : [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Aditya Kumar — Full Stack Developer, Lucknow, India" }];
  return {
    title: opts.absolute ? { absolute: opts.title } : opts.title,
    description: opts.description,
    // Page-level `alternates` and `twitter` replace the root layout's, so the shared values are repeated here.
    alternates: {
      canonical: opts.path,
      types: {
        "text/plain": [{ url: "/llms.txt", title: "LLM-readable profile" }],
        "application/rss+xml": [{ url: "/rss.xml", title: "Aditya Kumar's blog" }],
      },
    },
    openGraph: {
      title: fullTitle,
      description: opts.description,
      url: opts.path,
      siteName: OWNER_NAME,
      locale: "en_IN",
      type: opts.type || "website",
      images,
    },
    twitter: {
      card: "summary_large_image",
      site: TWITTER_HANDLE,
      creator: TWITTER_HANDLE,
      title: fullTitle,
      description: opts.description,
      images: images.map((i) => i.url),
    },
  };
}

/** Clamp a description to ~160 chars on a word boundary. */
export function clampDescription(text: string, max = 160) {
  const clean = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,.;:—-]+$/, "") + "…";
}
