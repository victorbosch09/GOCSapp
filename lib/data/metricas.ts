import "server-only";
import { createClient } from "@/lib/supabase/server";

export type KpiSnapshot = {
  code: string;
  name: string;
  grupo: string;
  nota: number | null;
  sesion_fecha: string | null;
};

export type MetricasSnapshot = {
  nota_general: number | null;
  en_evaluacion: boolean;
  fundamentos: KpiSnapshot[];
  habilidades: KpiSnapshot[];
  primera_sesion: { numero: number; fecha: string; tema: string } | null;
};

export async function getOwnMetricasSnapshot(): Promise<MetricasSnapshot> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Check if the kpis table exists; if not (migration not yet applied) return empty
  const { error: tableCheck } = await supabase.from("kpis").select("id").limit(1);
  if (tableCheck) {
    return { nota_general: null, en_evaluacion: true, fundamentos: [], habilidades: [], primera_sesion: null };
  }

  if (!user) return { nota_general: null, en_evaluacion: true, fundamentos: [], habilidades: [], primera_sesion: null };

  // Fetch all KPIs
  const { data: kpis } = await supabase
    .from("kpis")
    .select("id, code, name, grupo")
    .eq("activo", true)
    .order("sort_order");

  if (!kpis?.length) {
    return { nota_general: null, en_evaluacion: true, fundamentos: [], habilidades: [], primera_sesion: null };
  }

  // Fetch the soldier's latest published evaluation per KPI
  const { data: evals } = await supabase
    .from("evaluaciones")
    .select("kpi_id, nota, sesiones_entrenamiento!inner(fecha, estado)")
    .eq("profile_id", user.id)
    .eq("sesiones_entrenamiento.estado", "publicada")
    .not("nota", "is", null)
    .order("sesiones_entrenamiento.fecha", { ascending: false });

  // Build a map: kpi_id -> latest nota + fecha
  const latestByKpi = new Map<string, { nota: number; fecha: string }>();
  for (const e of evals ?? []) {
    if (!latestByKpi.has(e.kpi_id)) {
      const sesion = e.sesiones_entrenamiento as unknown as { fecha: string };
      latestByKpi.set(e.kpi_id, { nota: e.nota as number, fecha: sesion.fecha });
    }
  }

  const fundamentos: KpiSnapshot[] = [];
  const habilidades: KpiSnapshot[] = [];

  for (const k of kpis) {
    if (k.grupo === "Aparte") continue;
    const entry = latestByKpi.get(k.id);
    const snap: KpiSnapshot = { code: k.code, name: k.name, grupo: k.grupo, nota: entry?.nota ?? null, sesion_fecha: entry?.fecha ?? null };
    if (k.grupo === "Fundamentos") fundamentos.push(snap);
    else habilidades.push(snap);
  }

  // nota_general: average of latest nota for all 5 fundamentos (not null)
  const fundamentosNotas = fundamentos.map((f) => f.nota).filter((n): n is number => n !== null);
  const en_evaluacion = fundamentosNotas.length < 5;
  const nota_general = en_evaluacion ? null : Math.round(fundamentosNotas.reduce((a, b) => a + b, 0) / 5);

  // Next/first upcoming session
  const { data: sesiones } = await supabase
    .from("sesiones_entrenamiento")
    .select("numero, fecha, tema")
    .in("estado", ["programada", "abierta"])
    .order("fecha")
    .limit(1);

  const primera_sesion = sesiones?.[0] ?? null;

  return { nota_general, en_evaluacion, fundamentos, habilidades, primera_sesion };
}
