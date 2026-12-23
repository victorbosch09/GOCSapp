import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Blog de Milsim en Español | GOCS",
  description: "Artículos sobre milsim, Arma Reforger, táctica y la vida en el GOCS. Aprende los procedimientos, mejora como jugador y únete a la unidad.",
  alternates: { canonical: "https://www.gocsmilsim.com/blog" },
  openGraph: { url: "https://www.gocsmilsim.com/blog" },
};

const CATEGORIES = ["Fundamentos", "Arma Reforger", "Táctica", "La unidad"];
const catSlug = (c: string) => c.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ /g, "-");

async function getPosts() {
  try {
    const admin = createAdminClient() as any;
    const { data } = await admin
      .from("posts")
      .select("title,slug,summary,category,cover_url,cover_alt,published_at,author")
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false });
    return data ?? [];
  } catch { return []; }
}

export default async function BlogIndex() {
  const posts = await getPosts();
  const featured = posts[0];
  const rest = posts.slice(1);

  return (
    <div style={{ background: "#0B1011", color: "#E8E4DA", minHeight: "100vh", paddingTop: 68 }}>
      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "clamp(48px,5vw,72px) 24px" }}>
        <h1 style={{ margin: "0 0 8px", fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 900, fontSize: "clamp(52px,7vw,96px)", lineHeight: 0.9, textTransform: "uppercase" }}>
          Milsim<br />en Español
        </h1>
        <p style={{ margin: "0 0 40px", color: "#A3ADAD", fontSize: 18, maxWidth: "36em" }}>Procedimientos, táctica y la vida en el GOCS. Para jugadores de todos los niveles.</p>

        {/* Categories */}
        <nav aria-label="Categorías" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 48 }}>
          <Link href="/blog" style={{ padding: "7px 16px", background: "#C4161F", color: "#fff", textDecoration: "none", fontSize: 13, fontWeight: 600 }}>Todos</Link>
          {CATEGORIES.map((c) => (
            <Link key={c} href={`/blog/categoria/${catSlug(c)}`} style={{ padding: "7px 16px", border: "1px solid rgba(255,255,255,0.15)", color: "#E8E4DA", textDecoration: "none", fontSize: 13, fontWeight: 500 }}>{c}</Link>
          ))}
        </nav>

        {posts.length === 0 && (
          <p style={{ color: "#A3ADAD" }}>Pronto llegan los primeros artículos.</p>
        )}

        {/* Featured */}
        {featured && (
          <Link href={`/blog/${featured.slug}`} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(380px,100%),1fr))", gap: "32px 56px", alignItems: "center", textDecoration: "none", color: "#E8E4DA", marginBottom: 64, borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: 64 }}>
            {featured.cover_url && (
              <div style={{ position: "relative", aspectRatio: "16/9", overflow: "hidden" }}>
                <Image src={featured.cover_url} alt={featured.cover_alt ?? ""} fill style={{ objectFit: "cover" }} sizes="(max-width:860px) 100vw, 50vw" priority />
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#C4161F" }}>{featured.category} · Destacado</span>
              <h2 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 800, fontSize: "clamp(36px,4vw,60px)", lineHeight: 0.95 }}>{featured.title}</h2>
              {featured.summary && <p style={{ margin: 0, color: "#A3ADAD", fontSize: 17 }}>{featured.summary}</p>}
              <span style={{ color: "#C4161F", fontWeight: 600, fontSize: 15 }}>Leer artículo</span>
            </div>
          </Link>
        )}

        {/* Grid */}
        {rest.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(300px,100%),1fr))", gap: 40 }}>
            {rest.map((p: any) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} style={{ textDecoration: "none", color: "#E8E4DA", display: "flex", flexDirection: "column", gap: 14 }}>
                {p.cover_url && (
                  <div style={{ position: "relative", aspectRatio: "16/9", overflow: "hidden" }}>
                    <Image src={p.cover_url} alt={p.cover_alt ?? ""} fill style={{ objectFit: "cover" }} sizes="(max-width:860px) 100vw, 33vw" loading="lazy" />
                  </div>
                )}
                <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#C4161F" }}>{p.category}</span>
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
