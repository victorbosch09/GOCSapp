import { requireInstructorOrStaff } from "@/lib/data/profile";
import { BlogEditor } from "@/components/admin/blog-editor";

export default async function NewPostPage() {
  await requireInstructorOrStaff();
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Nuevo artículo</h1>
      <BlogEditor />
    </div>
  );
}
