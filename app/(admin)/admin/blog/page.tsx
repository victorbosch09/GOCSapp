import Link from "next/link";
import { PageHeader } from "@/components/portal/page-header";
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
      <PageHeader area="mando" title="Blog" description={`${posts.length} artículos`} className="mb-7">
        <Link href="/admin/blog/nuevo" className="inline-flex min-h-10 items-center rounded-[0.625rem] bg-primary px-4 text-sm font-semibold text-white">
          Nuevo artículo
        </Link>
      </PageHeader>

      <div className="overflow-x-auto rounded-2xl bg-card px-2">
        <table className="w-full text-sm">
          <thead className="text-muted-foreground">
            <tr>
              <th className="text-left px-4 py-3 font-normal">Título</th>
              <th className="text-left px-4 py-3 font-normal hidden md:table-cell">Categoría</th>
              <th className="text-left px-4 py-3 font-normal">Estado</th>
              <th className="text-left px-4 py-3 font-normal hidden lg:table-cell">Actualizado</th>
              <th><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p: any) => (
              <tr key={p.id} className="border-t border-border hover:bg-muted/20">
                <td className="px-4 py-3 font-medium">{p.title}</td>
                <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{p.category}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.status === "published" ? "bg-green-500/15 text-green-400" : "bg-muted text-muted-foreground"}`}>
                    {p.status === "published" ? "Publicado" : "Borrador"}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell text-xs">
                  {new Date(p.updated_at).toLocaleDateString("es-PA", { day: "2-digit", month: "short", year: "numeric" })}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/blog/${p.id}`} className="font-medium underline underline-offset-4">Editar</Link>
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
