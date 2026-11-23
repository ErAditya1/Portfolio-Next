import { Metadata } from "next";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import Blog from "@/models/Blog";
import Link from "next/link";
import { ArrowLeft, Clock, Eye, ChevronLeft, ChevronRight } from "lucide-react";
import { ViewTracker } from "@/components/public/ViewTracker";
import { ImageCarousel } from "@/components/public/ImageCarousel";
import { JsonLd } from "@/components/public/JsonLd";
import { pageMeta, clampDescription } from "@/lib/seo/meta";
import { graph, webPageNode, breadcrumbNode } from "@/lib/seo/schema";
import { PERSON_ID, absUrl } from "@/lib/seo/site";
import { cleanHtmlContent } from "@/lib/clean-content";

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getBlogBySlug(rawSlug: string) {
  try {
    await connectDB();
    const slug = decodeURIComponent(rawSlug).trim();
    const blog = await Blog.findOne({ 
      $and: [
        { published: true },
        {
          $or: [
            { slug: slug },
            { slug: slug.toLowerCase() },
            { slug: rawSlug }
          ]
        }
      ]
    }).lean();
    if (blog) {
      return JSON.parse(JSON.stringify(blog));
    }
  } catch (e) {
    console.error("DB error fetching blog detail:", e);
  }

  return null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getBlogBySlug(slug);
  if (!blog) return { title: "Post not found", robots: { index: false } };

  const title = blog.seoTitle || blog.title;
  const description = clampDescription(blog.seoDescription || blog.excerpt);
  const base = pageMeta({
    title,
    description,
    path: `/blog/${blog.slug}`,
    type: "article",
    ...(blog.coverImage && { images: [{ url: blog.coverImage, alt: blog.title }] }),
  });

  return {
    ...base,
    keywords: [...(blog.tags || []).slice(0, 8), "Aditya Kumar"],
    authors: [{ name: "Aditya Kumar", url: absUrl("/about") }],
    openGraph: {
      ...base.openGraph,
      type: "article",
      authors: [absUrl("/about")],
      publishedTime: blog.createdAt ? new Date(blog.createdAt).toISOString() : undefined,
      modifiedTime: blog.updatedAt ? new Date(blog.updatedAt).toISOString() : undefined,
      tags: blog.tags,
    },
  };
}

export async function generateStaticParams() {
  try {
    await connectDB();
    const blogs = await Blog.find({ published: true }, "slug").lean();
    return blogs.map((b) => ({ slug: b.slug }));
  } catch (e) {
    console.error("Error generating static params for blogs:", e);
    return [];
  }
}

export default async function BlogDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const blog = await getBlogBySlug(slug);
  if (!blog) notFound();

  // Fetch suggested blogs (next and previous)
  let nextBlog = null;
  let prevBlog = null;

  try {
    await connectDB();
    const [nextB, prevB] = await Promise.all([
      Blog.findOne({ published: true, createdAt: { $gt: blog.createdAt } }).sort({ createdAt: 1 }).select("slug title").lean(),
      Blog.findOne({ published: true, createdAt: { $lt: blog.createdAt } }).sort({ createdAt: -1 }).select("slug title").lean(),
    ]);
    nextBlog = nextB ? JSON.parse(JSON.stringify(nextB)) : null;
    prevBlog = prevB ? JSON.parse(JSON.stringify(prevB)) : null;
  } catch (e) {
    console.error("DB error fetching suggested blogs:", e);
  }

  const allImages = blog.images?.length > 0 ? blog.images : (blog.coverImage ? [blog.coverImage] : []);

  const pagePath = `/blog/${blog.slug}`;
  const postId = `${absUrl(pagePath)}#article`;
  const wordCount = cleanHtmlContent(String(blog.content || "")).replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  const blogSchema = graph(
    webPageNode({ path: pagePath, name: blog.title, description: blog.excerpt, mainEntity: { "@id": postId }, dateModified: blog.updatedAt }),
    {
      "@type": ["BlogPosting", "TechArticle"],
      "@id": postId,
      headline: blog.title,
      description: blog.seoDescription || blog.excerpt,
      ...(blog.coverImage && { image: blog.coverImage }),
      datePublished: blog.createdAt,
      dateModified: blog.updatedAt || blog.createdAt,
      inLanguage: "en",
      mainEntityOfPage: { "@id": `${absUrl(pagePath)}#webpage` },
      author: { "@id": PERSON_ID },
      publisher: { "@id": PERSON_ID },
      keywords: (blog.tags || []).join(", "),
      wordCount,
      isPartOf: { "@type": "Blog", "@id": `${absUrl("/blog")}#webpage`, name: "Aditya Kumar's Blog" },
    },
    breadcrumbNode([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
      { name: blog.title, path: pagePath },
    ])
  );

  return (
    <main className="min-h-screen pt-28 pb-20 relative overflow-hidden">
      <JsonLd data={blogSchema} />
      {/* Background accents */}
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[120px] -z-10" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-[120px] -z-10" />

      <ViewTracker type="blog" slug={slug} />
      <div className="max-w-4xl mx-auto px-6">
        <Link href="/blog" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-10 transition-colors group text-sm font-medium">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Blog
        </Link>

        {/* Header Section */}
        <div className="space-y-6 mb-12">
          <div className="flex flex-wrap gap-2">
            {blog.tags.map((tag: string) => (
              <span key={tag} className="text-[10px] px-3 py-1 bg-card border border-border text-muted-foreground rounded-full uppercase tracking-widest font-bold shadow-sm">
                #{tag}
              </span>
            ))}
          </div>
          
          <h1 className="text-4xl md:text-5xl font-black text-foreground leading-[1.1] tracking-tight">
            {blog.title}
          </h1>

          <div className="flex flex-wrap items-center gap-6 pt-2">
             <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-pink-600 dark:from-purple-500 dark:to-pink-500 p-[1px]">
                  <div className="w-full h-full rounded-full bg-background flex items-center justify-center overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/aditya_profile.png" alt="Aditya Kumar" className="w-full h-full object-cover" />
                  </div>
                </div>
                <Link href="/about" rel="author" className="text-sm font-bold text-foreground hover:text-indigo-600 dark:hover:text-indigo-400">
                  Aditya Kumar
                </Link>
             </div>
             <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground border-l border-border pl-6">
                <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{blog.readTime} min read</span>
                <span className="flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" />{blog.views} views</span>
                <span>{new Date(blog.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</span>
             </div>
          </div>
        </div>

        {/* Hero Image / Carousel */}
        {allImages.length > 0 && (
          <div className="mb-16">
            <ImageCarousel images={allImages} title={blog.title} />
          </div>
        )}

        {/* Content */}
        <article className="max-w-3xl mx-auto mb-20">
          <div className="prose prose-slate dark:prose-invert prose-lg max-w-none 
            prose-headings:text-foreground prose-headings:font-black tracking-tight
            prose-p:text-muted-foreground prose-p:leading-[1.8]
            prose-a:text-primary prose-a:no-underline hover:prose-a:underline
            prose-code:text-pink-600 dark:prose-code:text-pink-300 prose-code:bg-accent prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md
            prose-pre:bg-card prose-pre:border prose-pre:border-border prose-pre:rounded-2xl prose-pre:p-6 prose-pre:shadow-sm
            prose-blockquote:border-primary prose-blockquote:bg-accent/50 prose-blockquote:p-6 prose-blockquote:rounded-r-2xl prose-blockquote:text-foreground prose-blockquote:font-medium
            prose-img:rounded-3xl prose-img:border prose-img:border-border prose-img:shadow-md"
          >
            <div className="blog-content" dangerouslySetInnerHTML={{ __html: cleanHtmlContent(blog.content) }} />
          </div>
        </article>

        {/* Suggested Blogs */}
        <div className="pt-8 border-t border-border">
          <h3 className="text-lg font-bold text-foreground mb-4">Suggested Posts</h3>
          <div className="grid grid-cols-2 gap-3">
            {prevBlog ? (
              <Link href={`/blog/${prevBlog.slug}`} className="group p-3 bg-card border border-border rounded-xl hover:border-primary/50 transition-all flex flex-col gap-1">
                <span className="text-[10px] font-medium text-muted-foreground flex items-center gap-1">
                  <ChevronLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" /> Previous
                </span>
                <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">{prevBlog.title}</span>
              </Link>
            ) : <div />}
            
            {nextBlog ? (
              <Link href={`/blog/${nextBlog.slug}`} className="group p-3 bg-card border border-border rounded-xl hover:border-primary/50 transition-all flex flex-col gap-1 text-right">
                <span className="text-[10px] font-medium text-muted-foreground flex items-center gap-1 justify-end">
                  Next <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </span>
                <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">{nextBlog.title}</span>
              </Link>
            ) : <div />}
          </div>
        </div>
      </div>
    </main>
  );
}

