import type { MetadataRoute } from "next";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const BASE = "https://www.gocsmilsim.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const static_pages = [
    { url: BASE, lastModified: new Date(), priority: 1.0 },
    { url: `${BASE}/blog`, lastModified: new Date(), priority: 0.9 },
    { url: `${BASE}/organigrama`, lastModified: new Date(), priority: 0.6 },
    { url: `${BASE}/registro`, lastModified: new Date(), priority: 0.8 },
    ...[
      "fundamentos", "arma-reforger", "tactica", "la-unidad",
    ].map((slug) => ({ url: `${BASE}/blog/categoria/${slug}`, lastModified: new Date(), priority: 0.7 })),
  ];

  try {
    const admin = createAdminClient() as any;
    const { data: posts } = await admin
      .from("posts")
      .select("slug,updated_at")
      .eq("status", "published")
      .lte("published_at", new Date().toISOString());

    const post_pages = (posts ?? []).map((p: any) => ({
      url: `${BASE}/blog/${p.slug}`,
      lastModified: new Date(p.updated_at),
      priority: 0.8,
    }));

    return [...static_pages, ...post_pages];
  } catch {
    return static_pages;
  }
}
