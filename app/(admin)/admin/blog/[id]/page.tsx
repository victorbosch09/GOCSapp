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
      <h1 className="text-2xl font-bold mb-6">Editar artículo</h1>
      <BlogEditor post={post} />
    </div>
  );
}
