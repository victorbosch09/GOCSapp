"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveBlogPost } from "@/lib/actions/blog";

const CATEGORIES = ["Fundamentos", "Arma Reforger", "Táctica", "La unidad"];

export function BlogEditor({ post }: { post?: any }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [summary, setSummary] = useState(post?.summary ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [category, setCategory] = useState(post?.category ?? CATEGORIES[0]);
  const [seoTitle, setSeoTitle] = useState(post?.seo_title ?? "");
  const [seoDesc, setSeoDesc] = useState(post?.seo_desc ?? "");
  const [status, setStatus] = useState(post?.status ?? "draft");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);

  const autoSlug = (t: string) =>
    t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  function handleTitleChange(v: string) {
    setTitle(v);
    if (!post) setSlug(autoSlug(v));
    if (!seoTitle) setSeoTitle(v);
  }

  async function handleSave(newStatus?: string) {
    setError("");
    startTransition(async () => {
      try {
        const res = await saveBlogPost({
          id: post?.id,
          title, slug, summary, body, category,
          seo_title: seoTitle, seo_desc: seoDesc,
          status: newStatus ?? status,
        });
        if (res?.error) { setError(res.error); return; }
        router.push("/admin/blog");
        router.refresh();
      } catch (e: any) {
        setError(e.message ?? "Error al guardar");
      }
    });
  }

  const seoTitleWarn = seoTitle.length > 60;
  const seoDescWarn = seoDesc.length > 155;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      {error && <div className="rounded-md bg-destructive/15 px-4 py-3 text-sm text-destructive">{error}</div>}

      {/* Title + slug */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold">Título <span className="text-destructive">*</span></label>
        <input value={title} onChange={(e) => handleTitleChange(e.target.value)} placeholder="Título del artículo" className="rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-ring" />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold">Slug (URL)</label>
        <input value={slug} onChange={(e) => setSlug(autoSlug(e.target.value))} className="rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base font-mono focus:outline-none focus:ring-2 focus:ring-ring" />
        <p className="text-xs text-muted-foreground">gocsmilsim.com/blog/<strong>{slug || "..."}</strong></p>
      </div>

      {/* Category */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold">Categoría</label>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-ring">
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Summary */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold">Resumen</label>
        <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} placeholder="Breve descripción del artículo" className="rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-ring resize-y" />
      </div>

      {/* Body */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold">Cuerpo (Markdown)</label>
          <button type="button" onClick={() => setPreview((p) => !p)} className="text-xs text-primary underline">{preview ? "Editar" : "Vista previa"}</button>
        </div>
        {preview ? (
          <div className="rounded-md border border-border bg-background px-4 py-3 text-sm min-h-48 prose prose-invert max-w-none" style={{ whiteSpace: "pre-wrap" }}>
            {body || <span className="text-muted-foreground">Sin contenido</span>}
          </div>
        ) : (
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={16} placeholder="# Título&#10;&#10;Contenido en Markdown..." className="rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base font-mono focus:outline-none focus:ring-2 focus:ring-ring resize-y" />
        )}
      </div>

      {/* SEO */}
      <div className="rounded-2xl bg-card p-5 flex flex-col gap-4">
        <p className="text-sm font-semibold">SEO</p>
        <div className="flex flex-col gap-2">
          <label className="text-xs text-muted-foreground">Título SEO {seoTitle.length}/60 {seoTitleWarn && <span className="text-destructive font-semibold">— demasiado largo</span>}</label>
          <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className="rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs text-muted-foreground">Descripción SEO {seoDesc.length}/155 {seoDescWarn && <span className="text-destructive font-semibold">— demasiado larga</span>}</label>
          <textarea value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} rows={2} className="rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
        </div>
        {/* Google preview */}
        <div className="rounded-md bg-muted/30 p-3 text-xs">
          <p className="text-blue-400 font-medium truncate">{seoTitle || title || "Título del artículo"}</p>
          <p className="text-green-500/80 text-[11px]">gocsmilsim.com/blog/{slug || "..."}</p>
          <p className="text-muted-foreground line-clamp-2 mt-0.5">{seoDesc || summary || "Descripción..."}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => handleSave("draft")} disabled={pending || !title} className="min-h-10 rounded-[0.625rem] border border-input px-4 py-2 text-sm font-medium hover:bg-muted/30 disabled:opacity-50">
          Guardar borrador
        </button>
        <button type="button" onClick={() => handleSave("published")} disabled={pending || !title} className="min-h-10 rounded-[0.625rem] bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
          {status === "published" ? "Actualizar" : "Publicar"}
        </button>
        {status === "published" && (
          <button type="button" onClick={() => handleSave("draft")} disabled={pending} className="min-h-10 rounded-[0.625rem] border border-input px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted/30 disabled:opacity-50">
            Despublicar
          </button>
        )}
      </div>
    </div>
  );
}
