import { PageHeader } from "@/components/portal/page-header";
import Link from "next/link";
import { requireInstructorOrStaff } from "@/lib/data/profile";
import { BlogEditor } from "@/components/admin/blog-editor";

export default async function NewPostPage() {
  await requireInstructorOrStaff();
  return (
    <div>
      <PageHeader area="mando" title="Nuevo artículo" className="mb-7" back={<Link href="/admin/blog" className="mb-2 inline-block text-sm text-muted-foreground underline underline-offset-4">Volver al blog</Link>} />
      <BlogEditor />
    </div>
  );
}
