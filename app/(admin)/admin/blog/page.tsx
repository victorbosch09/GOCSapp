import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireInstructorOrStaff } from "@/lib/data/profile";

async function getAllPosts() {
  const admin = createAdminClient() as any;
  const { data } = await admin
    .from("posts")
    .select("id,title,slug,category,status,published_at,updated_at")
    .order("updated_at", { ascending: false });
  return data ?? [];
}

export default async function AdminBlogList() {
  await requireInstructorOrStaff();
  const posts = await getAllPosts();

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 className="text-2xl font-bold">Blog</h1>
          <p className="text-muted-foreground text-sm">{posts.length} artículos</p>
        </div>
        <Link href="/admin/blog/nuevo" className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">
          + Nuevo artículo
        </Link>
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Título</th>
              <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Categoría</th>
              <th className="text-left px-4 py-3 font-semibold">Estado</th>
              <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Actualizado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {posts.map((p: any) => (
              <tr key={p.id} className="border-t border-border hover:bg-muted/20">
                <td className="px-4 py-3 font-medium">{p.title}</td>
                <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{p.category}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${p.status === "published" ? "bg-green-500/15 text-green-400" : "bg-muted text-muted-foreground"}`}>
                    {p.status === "published" ? "Publicado" : "Borrador"}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell text-xs">
                  {new Date(p.updated_at).toLocaleDateString("es-PA", { day: "2-digit", month: "short", year: "numeric" })}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/blog/${p.id}`} className="text-xs font-medium text-primary hover:underline">Editar</Link>
                </td>
              </tr>
            ))}
            {posts.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No hay artículos todavía.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
