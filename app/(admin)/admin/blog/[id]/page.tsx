import { PageHeader } from "@/components/portal/page-header";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireInstructorOrStaff } from "@/lib/data/profile";
import { createAdminClient } from "@/lib/supabase/admin";
import { BlogEditor } from "@/components/admin/blog-editor";

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireInstructorOrStaff();
  const { id } = await params;
  const admin = createAdminClient() as any;
  const { data: post } = await admin.from("posts").select("*").eq("id", id).single();
  if (!post) notFound();

  return (
    <div>
      <PageHeader area="mando" title="Editar artículo" className="mb-7" back={<Link href="/admin/blog" className="mb-2 inline-block text-sm text-muted-foreground underline underline-offset-4">Volver al blog</Link>} />
      <BlogEditor post={post} />
    </div>
  );
}
