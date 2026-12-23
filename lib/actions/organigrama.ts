"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireInstructorOrStaff } from "@/lib/data/profile";

export async function uploadMemberPhoto(formData: FormData) {
  await requireInstructorOrStaff();
  const admin = createAdminClient() as any;

  const id = formData.get("id") as string;
  const file = formData.get("file") as File;
  if (!id || !file || file.size === 0) return { error: "Datos incompletos" };

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const path = `${id}.${ext}`;
  const bytes = await file.arrayBuffer();

  const { error: upErr } = await admin.storage
    .from("member-photos")
    .upload(path, bytes, { contentType: file.type, upsert: true });
  if (upErr) return { error: upErr.message };

  const { data: { publicUrl } } = admin.storage.from("member-photos").getPublicUrl(path);

  const { error: dbErr } = await admin
    .from("members")
    .update({ foto_url: `${publicUrl}?v=${Date.now()}` })
    .eq("id", id);
  if (dbErr) return { error: dbErr.message };

  revalidatePath("/organigrama");
  revalidatePath("/admin/organigrama");
  return { ok: true };
}

export async function addMember(data: {
  callsign: string;
  nombre?: string;
  cargo?: string;
  designacion?: string;
  escuadra: string;
  equipo?: string;
}) {
  await requireInstructorOrStaff();
  if (!data.callsign?.trim() || !data.escuadra) return { error: "Callsign y escuadra son obligatorios" };
  const admin = createAdminClient() as any;
  const { error } = await admin.from("members").insert({
    callsign: data.callsign.trim().toUpperCase(),
    nombre: data.nombre?.trim() || null,
    cargo: data.cargo?.trim() || null,
    designacion: data.designacion?.trim() || null,
    escuadra: data.escuadra,
    equipo: data.equipo || null,
    activo: true,
  });
  if (error) return { error: error.message };
  revalidatePath("/organigrama");
  revalidatePath("/admin/organigrama");
  return { ok: true };
}

export async function updateMemberField(id: string, field: string, value: string) {
  await requireInstructorOrStaff();
  const admin = createAdminClient() as any;
  const { error } = await admin.from("members").update({ [field]: value }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/organigrama");
  revalidatePath("/admin/organigrama");
  return { ok: true };
}
