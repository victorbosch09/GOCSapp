import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { calcularNota, calcNotaGeneral, colorNota } from "@/lib/metrics/calcular";

const FUNDAMENTOS = ["comunicacion", "decision", "disciplina_tiro", "control_fuego", "trc"];

export const getSesiones = cache(async () => {
  const admin = createAdminClient() as any;
  const { data } = await admin
    .from("sesiones_entrenamiento")
    .select("*, sesion_kpis(kpi_codigo)")
    .order("numero", { ascending: true });
  return (data ?? []) as SesionEntrenamiento[];
});

export const getKpis = cache(async () => {
  const admin = createAdminClient() as any;
  const { data } = await admin
    .from("kpis")
    .select("*, kpi_criterios(orden, criterio)")
    .eq("activo", true)
    .order("orden", { ascending: true });
  return (data ?? []) as Kpi[];
});

export const getOwnMetricas = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const admin = createAdminClient() as any;
  const { data: evals } = await admin
    .from("evaluaciones")
    .select("kpi_codigo, nota, updated_at, sesion:sesiones_entrenamiento(numero, fecha, estado)")
    .eq("profile_id", user.id)
    .not("nota", "is", null)
    .order("updated_at", { ascending: false });

  const { data: kpis } = await admin
    .from("kpis")
    .select("*")
    .eq("activo", true)
    .order("orden", { ascending: true });

  const ultimasNotas: Record<string, { nota: number; fecha: string; sesion_numero: number }> = {};
  for (const e of (evals ?? [])) {
    if (e.sesion?.estado !== "publicada") continue;
    if (!ultimasNotas[e.kpi_codigo]) {
      ultimasNotas[e.kpi_codigo] = { nota: e.nota, fecha: e.sesion.fecha, sesion_numero: e.sesion.numero };
    }
  }

  const fundamentos = FUNDAMENTOS.map((k) => ultimasNotas[k]?.nota ?? null);
  const notaGeneral = calcNotaGeneral(fundamentos);

  return { ultimasNotas, kpis: kpis ?? [], notaGeneral };
});

export const getAllMetricasForAdmin = cache(async () => {
  const admin = createAdminClient() as any;
  const [{ data: profiles }, { data: evals }, { data: kpis }] = await Promise.all([
    admin.from("profiles").select("id, callsign, squad, approved").eq("approved", true),
    admin.from("evaluaciones").select("profile_id, kpi_codigo, nota, updated_at, sesion:sesiones_entrenamiento(estado)").not("nota", "is", null),
    admin.from("kpis").select("*").eq("activo", true).order("orden", { ascending: true }),
  ]);

  const byProfile: Record<string, Record<string, number>> = {};
  for (const e of (evals ?? [])) {
    if (e.sesion?.estado !== "publicada") continue;
    if (!byProfile[e.profile_id]) byProfile[e.profile_id] = {};
    if (byProfile[e.profile_id][e.kpi_codigo] === undefined) {
      byProfile[e.profile_id][e.kpi_codigo] = e.nota;
    }
  }

  return { profiles: profiles ?? [], byProfile, kpis: kpis ?? [] };
});

export const getEvaluadorSesion = cache(async (sesionId: string) => {
  const admin = createAdminClient() as any;
  const [{ data: sesion }, { data: profiles }, { data: kpis }, { data: evals }, { data: participantes }] = await Promise.all([
    admin.from("sesiones_entrenamiento").select("*, sesion_kpis(kpi_codigo)").eq("id", sesionId).single(),
    admin.from("profiles").select("id, callsign, squad").eq("approved", true).order("callsign"),
    admin.from("kpis").select("*, kpi_criterios(orden, criterio)").eq("activo", true).order("orden"),
    admin.from("evaluaciones").select("*").eq("sesion_id", sesionId),
    admin.from("sesion_participantes").select("profile_id, asistio").eq("sesion_id", sesionId),
  ]);
  return { sesion, profiles: profiles ?? [], kpis: kpis ?? [], evals: evals ?? [], participantes: participantes ?? [] };
});

// Types
export interface MetricasSnapshot {
  nota_general: number | null;
  en_evaluacion: boolean;
  fundamentos: { code: string; name: string; nota: number | null }[];
  primera_sesion: { fecha: string; tema: string } | null;
}

export interface Kpi {
  id: string;
  codigo: string;
  nombre: string;
  grupo: string;
  metodo: string;
  descripcion: string | null;
  consejo: string | null;
  orden: number;
  kpi_criterios?: { orden: number; criterio: string }[];
}

export interface SesionEntrenamiento {
  id: string;
  numero: number;
  fecha: string;
  tema: string;
  tipo: "evaluacion" | "entrenamiento";
  ejercicio: string | null;
  modalidad: string | null;
  tiempo_meta: number | null;
  nivel_fuego: number | null;
  modulos: number[] | null;
  estado: string;
  sesion_kpis?: { kpi_codigo: string }[];
}
