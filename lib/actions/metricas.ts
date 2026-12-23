"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireCommandStaff, requireInstructorOrStaff, getCurrentProfile } from "@/lib/data/profile";
import { calcularNota } from "@/lib/metrics/calcular";
import { sendPushToUser, sendPushToAll } from "@/lib/push";
import type { ActionResult } from "@/types/actions";

// ─────────────────────────────────────────────────────────────────────────────
// EVALUACIONES
// ─────────────────────────────────────────────────────────────────────────────
export async function guardarEvaluacion(input: {
  sesionId: string;
  profileId: string;
  kpiCodigo: string;
  datosCrudos: Record<string, unknown>;
  observacion?: string;
  tiempoMeta?: number;
}): Promise<ActionResult & { nota?: number | null }> {
  const me = await getCurrentProfile();
  const admin = createAdminClient() as any;

  const { data: profile } = await admin.from("profiles").select("is_command_staff, is_evaluador").eq("id", me.id).single();
  if (!profile?.is_command_staff && !profile?.is_evaluador) return { error: "Sin permiso." };
  if (input.profileId === me.id && !profile?.is_command_staff) return { error: "No puedes evaluarte a ti mismo." };

  const { data: kpi } = await admin.from("kpis").select("metodo").eq("codigo", input.kpiCodigo).single();
  if (!kpi) return { error: "KPI no encontrado." };

  const nota = calcularNota(kpi.metodo, input.datosCrudos, input.tiempoMeta);

  const { error } = await admin.from("evaluaciones").upsert(
    {
      sesion_id: input.sesionId,
      profile_id: input.profileId,
      kpi_codigo: input.kpiCodigo,
      datos_crudos: input.datosCrudos,
      nota,
      evaluador_id: me.id,
      observacion: input.observacion ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "sesion_id,profile_id,kpi_codigo" }
  );

  if (error) return { error: error.message };
  revalidatePath("/admin/metricas");
  return { success: true, nota };
}

// ─────────────────────────────────────────────────────────────────────────────
// PUBLICAR SESIÓN
// ─────────────────────────────────────────────────────────────────────────────
export async function publicarSesion(sesionId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient() as any;

  const { error } = await admin
    .from("sesiones_entrenamiento")
    .update({ estado: "publicada", updated_at: new Date().toISOString() })
    .eq("id", sesionId);

  if (error) return { error: error.message };

  const { data: sesion } = await admin.from("sesiones_entrenamiento").select("tema, numero").eq("id", sesionId).single();

  sendPushToAll({
    title: "Notas publicadas",
    body: `Se publicaron las notas de la sesión ${sesion?.numero}: ${sesion?.tema}`,
    url: "/entrenamiento/metricas",
    tag: "evaluacion",
  }).catch(() => {});

  revalidatePath("/admin/metricas");
  revalidatePath("/entrenamiento/metricas");
  return { success: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// CAMBIAR ESTADO SESIÓN
// ─────────────────────────────────────────────────────────────────────────────
export async function cambiarEstadoSesion(
  sesionId: string,
  estado: "programada" | "abierta" | "en_revision" | "publicada" | "cancelada"
): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient() as any;
  const { error } = await admin
    .from("sesiones_entrenamiento")
    .update({ estado, updated_at: new Date().toISOString() })
    .eq("id", sesionId);
  if (error) return { error: error.message };
  revalidatePath("/admin/metricas");
  revalidatePath("/entrenamiento");
  return { success: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// ASISTENCIA (via participantes)
// ─────────────────────────────────────────────────────────────────────────────
export async function marcarAsistencia(
  sesionId: string,
  profileId: string,
  asistio: boolean,
  lidero: boolean = false
): Promise<ActionResult> {
  const me = await getCurrentProfile();
  const admin = createAdminClient() as any;
  const { data: profile } = await admin.from("profiles").select("is_command_staff, is_evaluador").eq("id", me.id).single();
  if (!profile?.is_command_staff && !profile?.is_evaluador) return { error: "Sin permiso." };

  const { error } = await admin.from("sesion_participantes").upsert(
    { sesion_id: sesionId, profile_id: profileId, asistio, lidero, updated_at: new Date().toISOString() },
    { onConflict: "sesion_id,profile_id" }
  );
  if (error) return { error: error.message };

  if (asistio) {
    sendPushToUser(profileId, {
      title: "Asistencia registrada",
      body: "Tu asistencia al entrenamiento ha sido marcada.",
      url: "/asistencia",
      tag: "asistencia",
    }).catch(() => {});
  }

  revalidatePath("/admin/metricas");
  return { success: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// EDITAR KPI TEXTOS (mando)
// ─────────────────────────────────────────────────────────────────────────────
export async function editarKpi(
  codigo: string,
  fields: { descripcion?: string; consejo?: string; nombre?: string }
): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient() as any;
  const { error } = await admin.from("kpis").update(fields).eq("codigo", codigo);
  if (error) return { error: error.message };
  revalidatePath("/entrenamiento/metricas");
  return { success: true };
}
