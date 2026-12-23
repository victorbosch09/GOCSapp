"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireInstructorOrStaff } from "@/lib/data/profile";

export async function saveBlogPost(data: {
  id?: string;
  title: string;
  slug: string;
  summary?: string;
  body?: string;
  category: string;
  seo_title?: string;
  seo_desc?: string;
  status: string;
}) {
  await requireInstructorOrStaff();
  const admin = createAdminClient() as any;

  const payload = {
    title: data.title,
    slug: data.slug,
    summary: data.summary || null,
    body: data.body || null,
    category: data.category,
    seo_title: data.seo_title || null,
    seo_desc: data.seo_desc || null,
    status: data.status,
  };

  let error;
  if (data.id) {
    const res = await admin.from("posts").update(payload).eq("id", data.id);
    error = res.error;
  } else {
    const res = await admin.from("posts").insert(payload);
    error = res.error;
  }

  if (error) return { error: error.message };

  revalidatePath("/blog");
  revalidatePath("/");
  revalidatePath("/admin/blog");
  return { ok: true };
}

export async function deleteBlogPost(id: string) {
  await requireInstructorOrStaff();
  const admin = createAdminClient() as any;
  await admin.from("posts").delete().eq("id", id);
  revalidatePath("/blog");
  revalidatePath("/admin/blog");
}
