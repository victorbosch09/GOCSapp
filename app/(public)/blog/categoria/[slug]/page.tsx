import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";

const CATEGORIES: Record<string, string> = {
  "fundamentos": "Fundamentos",
  "arma-reforger": "Arma Reforger",
  "tactica": "Táctica",
  "la-unidad": "La unidad",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const name = CATEGORIES[slug];
  if (!name) return {};
  return {
    title: `${name} | Blog GOCS`,
    description: `Artículos de milsim sobre ${name.toLowerCase()} en Arma Reforger. Aprende y mejora como operador del GOCS.`,
    alternates: { canonical: `https://www.gocsmilsim.com/blog/categoria/${slug}` },
  };
}

export function generateStaticParams() {
  return Object.keys(CATEGORIES).map((slug) => ({ slug }));
}

async function getPostsByCategory(category: string) {
  try {
    const admin = createAdminClient() as any;
    const { data } = await admin
      .from("posts")
      .select("title,slug,summary,category,cover_url,cover_alt,published_at")
      .eq("status", "published")
      .eq("category", category)
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false });
    return data ?? [];
  } catch { return []; }
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const name = CATEGORIES[slug];
  if (!name) notFound();

  const posts = await getPostsByCategory(name);

  return (
    <div style={{ background: "#0B1011", color: "#E8E4DA", minHeight: "100vh", paddingTop: 68 }}>
      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "clamp(48px,5vw,72px) 24px" }}>
        <nav aria-label="Migas" style={{ fontSize: 13, color: "#A3ADAD", marginBottom: 24, display: "flex", gap: 8, alignItems: "center" }}>
          <Link href="/blog" style={{ color: "#A3ADAD", textDecoration: "none" }}>Blog</Link>
          <span>/</span>
          <span style={{ color: "#E8E4DA" }}>{name}</span>
        </nav>
        <h1 style={{ margin: "0 0 40px", fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 900, fontSize: "clamp(48px,6vw,80px)", lineHeight: 0.9 }}>{name}</h1>

        {posts.length === 0 ? (
          <p style={{ color: "#A3ADAD" }}>Pronto llegan los artículos de esta categoría.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(300px,100%),1fr))", gap: 40 }}>
            {posts.map((p: any) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} style={{ textDecoration: "none", color: "#E8E4DA", display: "flex", flexDirection: "column", gap: 14 }}>
                {p.cover_url && (
                  <div style={{ position: "relative", aspectRatio: "16/9", overflow: "hidden" }}>
                    <Image src={p.cover_url} alt={p.cover_alt ?? ""} fill style={{ objectFit: "cover" }} sizes="(max-width:860px) 100vw, 33vw" loading="lazy" />
                  </div>
                )}
                <h2 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: 32, lineHeight: 1 }}>{p.title}</h2>
                {p.summary && <p style={{ margin: 0, color: "#A3ADAD", fontSize: 15, lineHeight: 1.5 }}>{p.summary}</p>}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
