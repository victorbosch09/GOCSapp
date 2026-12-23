import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Source_Serif_4 } from "next/font/google";
import { createAdminClient } from "@/lib/supabase/admin";

const sourceSerif = Source_Serif_4({ subsets: ["latin"], weight: ["400", "600"], display: "swap" });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const admin = createAdminClient() as any;
    const { data } = await admin.from("posts").select("title,summary,seo_title,seo_desc,cover_url,cover_alt,slug,published_at").eq("slug", slug).eq("status", "published").single();
    if (!data) return {};
    return {
      title: data.seo_title ?? data.title,
      description: data.seo_desc ?? data.summary,
      alternates: { canonical: `https://www.gocsmilsim.com/blog/${slug}` },
      openGraph: {
        url: `https://www.gocsmilsim.com/blog/${slug}`,
        title: data.seo_title ?? data.title,
        description: data.seo_desc ?? data.summary,
        type: "article",
        publishedTime: data.published_at,
        images: data.cover_url ? [{ url: data.cover_url, alt: data.cover_alt ?? "" }] : [],
      },
    };
  } catch { return {}; }
}

function renderMarkdown(md: string): string {
  if (!md) return "";
  // Simple Markdown to HTML — sanitized, no external lib needed for basic use
  return md
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    // Restore intentional tags after escape (we'll add none)
    .replace(/^#{2}\s+(.+)$/gm, '<h2>$1</h2>')
    .replace(/^#{3}\s+(.+)$/gm, '<h3>$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" style="color:#C4161F">$1</a>')
    .replace(/^---$/gm, '<hr style="border:none;border-top:1px solid rgba(255,255,255,0.1);margin:32px 0">')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^/, '<p>')
    .replace(/$/, '</p>')
    .replace(/<p><h/g, '<h').replace(/<\/h(\d)><\/p>/g, '</h$1>')
    .replace(/<p><hr/g, '<hr').replace(/<\/hr><\/p>/g, '</hr>');
}

async function getPost(slug: string) {
  try {
    const admin = createAdminClient() as any;
    const { data } = await admin
      .from("posts")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .single();
    return data;
  } catch { return null; }
}

async function getRelated(category: string, slug: string) {
  try {
    const admin = createAdminClient() as any;
    const { data } = await admin
      .from("posts")
      .select("title,slug,category")
      .eq("status", "published")
      .eq("category", category)
      .neq("slug", slug)
      .lte("published_at", new Date().toISOString())
      .limit(3);
    return data ?? [];
  } catch { return []; }
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const related = await getRelated(post.category, slug);
  const dateStr = post.published_at
    ? new Date(post.published_at).toLocaleDateString("es-PA", { year: "numeric", month: "long", day: "numeric", timeZone: "America/Panama" })
    : "";

  const html = renderMarkdown(post.body ?? "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": post.seo_title ?? post.title,
    "description": post.seo_desc ?? post.summary,
    "datePublished": post.published_at,
    "dateModified": post.updated_at,
    "author": { "@type": "Organization", "name": post.author ?? "GOCS" },
    "publisher": { "@type": "Organization", "name": "GOCS Milsim", "logo": { "@type": "ImageObject", "url": "https://www.gocsmilsim.com/img/parche.png" } },
    "image": post.cover_url ?? "https://www.gocsmilsim.com/img/compartir.jpg",
    "mainEntityOfPage": `https://www.gocsmilsim.com/blog/${slug}`,
  };

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Inicio", "item": "https://www.gocsmilsim.com" },
      { "@type": "ListItem", "position": 2, "name": "Blog", "item": "https://www.gocsmilsim.com/blog" },
      { "@type": "ListItem", "position": 3, "name": post.title, "item": `https://www.gocsmilsim.com/blog/${slug}` },
    ],
  };

  return (
    <div style={{ background: "#0B1011", color: "#E8E4DA", minHeight: "100vh", paddingTop: 68 }}>
      {/* Cover image */}
      {post.cover_url && (
        <div style={{ position: "relative", width: "100%", height: "clamp(280px,40vw,580px)", marginBottom: 0 }}>
          <Image src={post.cover_url} alt={post.cover_alt ?? ""} fill priority style={{ objectFit: "cover" }} sizes="100vw" />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, #0B1011 0%, transparent 60%)" }} aria-hidden />
        </div>
      )}

      <article style={{ maxWidth: 760, margin: "0 auto", padding: "clamp(40px,5vw,72px) 24px" }}>
        {/* Breadcrumb */}
        <nav aria-label="Migas" style={{ fontSize: 13, color: "#A3ADAD", marginBottom: 24, display: "flex", gap: 8, alignItems: "center" }}>
          <Link href="/" style={{ color: "#A3ADAD", textDecoration: "none" }}>Inicio</Link>
          <span>/</span>
          <Link href="/blog" style={{ color: "#A3ADAD", textDecoration: "none" }}>Blog</Link>
          <span>/</span>
          <span style={{ color: "#E8E4DA" }}>{post.category}</span>
        </nav>

        <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#C4161F" }}>{post.category}</span>
        <h1 style={{ margin: "8px 0 20px", fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 900, fontSize: "clamp(42px,6vw,76px)", lineHeight: 0.92 }}>{post.title}</h1>

        <div style={{ display: "flex", gap: 16, alignItems: "center", color: "#A3ADAD", fontSize: 14, marginBottom: 40, flexWrap: "wrap" }}>
          <span>{post.author}</span>
          {dateStr && <><span>·</span><time dateTime={post.published_at}>{dateStr}</time></>}
        </div>

        {post.summary && (
          <p style={{ margin: "0 0 40px", fontSize: 20, lineHeight: 1.5, color: "#A3ADAD", borderLeft: "3px solid #C4161F", paddingLeft: 20 }}>{post.summary}</p>
        )}

        {/* Body */}
        {html && (
          <div
            className={sourceSerif.className}
            style={{ fontSize: 18, lineHeight: 1.75, color: "#E8E4DA" }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )}

        {!post.body && (
          <p style={{ color: "#A3ADAD", fontStyle: "italic" }}>Este artículo está en preparación.</p>
        )}
      </article>

      {/* Related */}
      {related.length > 0 && (
        <div style={{ maxWidth: 1320, margin: "0 auto", padding: "0 24px clamp(48px,5vw,72px)" }}>
          <hr style={{ border: "none", borderTop: "1px solid rgba(255,255,255,0.08)", marginBottom: 40 }} />
          <h2 style={{ margin: "0 0 24px", fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: 36, lineHeight: 1 }}>Sigue leyendo</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(260px,100%),1fr))", gap: 32 }}>
            {related.map((r: any) => (
              <Link key={r.slug} href={`/blog/${r.slug}`} style={{ textDecoration: "none", color: "#E8E4DA", display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#C4161F" }}>{r.category}</span>
                <h3 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: 28, lineHeight: 1 }}>{r.title}</h3>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* JSON-LD */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
    </div>
  );
}
