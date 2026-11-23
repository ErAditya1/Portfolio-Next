/** RSS 2.0 feed of published blog posts (also read by the GitHub profile README workflow). */
import { connectDB } from "@/lib/db";
import Blog from "@/models/Blog";

export const revalidate = 600;

const SITE_URL = (process.env.NEXTAUTH_URL || "https://eraditya.vercel.app").replace(/\/$/, "");
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

export async function GET() {
  let posts: { title: string; slug: string; excerpt: string; tags?: string[]; createdAt: Date }[] = [];
  try {
    await connectDB();
    posts = await Blog.find({ published: true })
      .select("title slug excerpt tags createdAt")
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
  } catch (e) {
    console.error("[rss] failed to load posts:", e);
  }

  const items = posts
    .map((p) => {
      const url = `${SITE_URL}/blog/${p.slug}`;
      const cats = (p.tags ?? []).map((t) => `<category>${esc(t)}</category>`).join("");
      return `<item><title>${esc(p.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${new Date(p.createdAt).toUTCString()}</pubDate><description>${esc(p.excerpt)}</description>${cats}</item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Aditya Kumar — Blog</title>
<link>${SITE_URL}/blog</link>
<atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>
<description>Full-stack development, SaaS, AI agents and automation by Aditya Kumar.</description>
<language>en</language>
${items}
</channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=600, s-maxage=600",
    },
  });
}
