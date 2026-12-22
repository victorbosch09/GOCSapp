import type { Metadata } from "next";
import { getOwnEvaluations, getTrainingMaterials, getOwnTrainingStats } from "@/lib/data/training";
import { getQuizzes, getOwnQuizAttempts, getQuizLeaderboard } from "@/lib/data/quiz";
import { formatDate, formatDateTime } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { QuizList } from "@/components/training/quiz-player";
import { TrainingStatsCard } from "@/components/training/stats-card";
import { LeaderboardCard } from "@/components/training/leaderboard-card";
import { MaterialsList } from "@/components/training/materials-list";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export const metadata: Metadata = { title: "Métricas & Entrenamiento — G.O.C.S." };

const RESULT_LABEL: Record<string, string> = {
  aprobado: "Aprobado",
  no_aprobado: "No aprobado",
  en_progreso: "En progreso",
};

const RESULT_BADGE: Record<string, string> = {
  aprobado: "bg-emerald-500/15 text-emerald-400",
  no_aprobado: "bg-destructive/15 text-destructive",
  en_progreso: "bg-amber-500/15 text-amber-400",
};

function scoreColor(nota: number | null): string {
  if (nota === null) return "text-muted-foreground";
  if (nota >= 80) return "text-emerald-400";
  if (nota >= 60) return "text-amber-400";
  return "text-destructive";
}

function scoreBg(nota: number | null): string {
  if (nota === null) return "border-white/10 bg-white/3";
  if (nota >= 80) return "border-emerald-500/30 bg-emerald-500/8";
  if (nota >= 60) return "border-amber-500/30 bg-amber-500/8";
  return "border-destructive/30 bg-destructive/8";
}

type KpiRow = { id: string; code: string; name: string; grupo: string; metodo: string; descripcion: string | null; consejo: string | null };
type EvalRow = { kpi_id: string; nota: number; sesion: { numero: number; fecha: string; tema: string } };

async function getOwnKpiData(userId: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any;

  const { data: kpis } = await admin
    .from("kpis")
    .select("id, code, name, grupo, metodo, descripcion, consejo")
    .eq("activo", true)
    .order("sort_order");

  if (!kpis?.length) return { kpis: [] as KpiRow[], evalsByKpi: new Map<string, EvalRow[]>() };

  const { data: evals } = await admin
    .from("evaluaciones")
    .select("kpi_id, nota, sesiones_entrenamiento!inner(numero, fecha, tema, estado)")
    .eq("profile_id", userId)
    .eq("sesiones_entrenamiento.estado", "publicada")
    .not("nota", "is", null)
    .order("sesiones_entrenamiento.fecha", { ascending: true });

  const evalsByKpi = new Map<string, EvalRow[]>();
  for (const e of evals ?? []) {
    const sesion = e.sesiones_entrenamiento as unknown as { numero: number; fecha: string; tema: string };
    const row: EvalRow = { kpi_id: e.kpi_id, nota: e.nota as number, sesion };
    if (!evalsByKpi.has(e.kpi_id)) evalsByKpi.set(e.kpi_id, []);
    evalsByKpi.get(e.kpi_id)!.push(row);
  }

  return { kpis: kpis as KpiRow[], evalsByKpi };
}

export default async function EntrenamientoPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [stats, evaluations, materials, quizzes, attempts, leaderboard, kpiData] = await Promise.all([
    getOwnTrainingStats(),
    getOwnEvaluations(),
    getTrainingMaterials(),
    getQuizzes(),
    getOwnQuizAttempts(),
    getQuizLeaderboard(),
    user ? getOwnKpiData(user.id) : Promise.resolve({ kpis: [] as KpiRow[], evalsByKpi: new Map<string, EvalRow[]>() }),
  ]);

  const { kpis, evalsByKpi } = kpiData;
  const fundamentos = kpis.filter((k) => k.grupo === "Fundamentos");
  const habilidades = kpis.filter((k) => k.grupo === "Habilidades");
  const aparte     = kpis.filter((k) => k.grupo === "Aparte");

  // nota_general = average of latest nota for all 5 fundamentos
  const latestFundamentosNotas = fundamentos.map((k) => {
    const rows = evalsByKpi.get(k.id);
    return rows?.length ? rows[rows.length - 1].nota : null;
  });
  const completedFundamentos = latestFundamentosNotas.filter((n): n is number => n !== null);
  const notaGeneral = completedFundamentos.length === 5
    ? Math.round(completedFundamentos.reduce((a, b) => a + b, 0) / 5)
    : null;

  const totalSesiones = kpis.length > 0 ? 13 : 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div
        className="relative overflow-hidden rounded-xl border border-white/8 p-6"
        style={{ background: "linear-gradient(135deg, oklch(0.14 0.03 160), oklch(0.12 0.02 160) 60%, oklch(0.52 0.20 25 / 15%) 100%)" }}
      >
        <div className="pointer-events-none absolute -top-8 -right-8 h-36 w-36 rounded-full bg-emerald-500/12 blur-3xl" />
        <div className="relative">
          <p className="text-[10px] uppercase tracking-widest text-emerald-400 mb-1">G.O.C.S. · Sistema de Métricas 2027</p>
          <h1 className="font-heading text-3xl">Métricas & Entrenamiento</h1>
          <p className="text-muted-foreground text-sm mt-1 max-w-xl">
            KPIs tácticos evaluados por instructores — 13 sesiones del primer trimestre 2027.
            {notaGeneral !== null && (
              <span className={`ml-2 font-semibold ${scoreColor(notaGeneral)}`}>
                Nota general: {notaGeneral}/100
              </span>
            )}
          </p>
        </div>
      </div>

      <Tabs defaultValue="kpis">
        <TabsList className="w-full max-w-sm">
          <TabsTrigger value="kpis" className="flex-1">KPIs Tácticos</TabsTrigger>
          <TabsTrigger value="quizzes" className="flex-1">Quizzes</TabsTrigger>
          <TabsTrigger value="historial" className="flex-1">Historial</TabsTrigger>
        </TabsList>

        {/* ── KPIs TAB ── */}
        <TabsContent value="kpis" className="mt-5 flex flex-col gap-6">
          {kpis.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-sm text-muted-foreground">
                  El sistema de KPIs estará disponible a partir del <strong className="text-foreground">5 de enero 2027</strong> — Primera evaluación.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* General score */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className={`rounded-xl border p-5 flex flex-col gap-1 ${scoreBg(notaGeneral)}`}>
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Nota General</span>
                  <span className={`font-heading text-4xl font-bold ${scoreColor(notaGeneral)}`}>
                    {notaGeneral ?? "—"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {completedFundamentos.length < 5
                      ? `Faltan ${5 - completedFundamentos.length} fundamentos por evaluar`
                      : "Promedio de los 5 fundamentos"}
                  </span>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/3 p-5 flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Sesiones completadas</span>
                  <span className="font-heading text-4xl font-bold text-foreground">
                    {evalsByKpi.size > 0 ? [...evalsByKpi.values()].flat().map(e => e.sesion.numero).filter((v, i, a) => a.indexOf(v) === i).length : 0}
                    <span className="text-muted-foreground text-xl">/{totalSesiones}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">del trimestre Q1 2027</span>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/3 p-5 flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Próxima sesión</span>
                  <span className="font-heading text-lg font-bold text-foreground">5 ene 2027</span>
                  <span className="text-xs text-muted-foreground">Primera evaluación base</span>
                </div>
              </div>

              {/* Fundamentos */}
              <div>
                <h2 className="font-heading text-sm uppercase tracking-wider text-muted-foreground mb-3">Fundamentos</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {fundamentos.map((k) => {
                    const rows = evalsByKpi.get(k.id) ?? [];
                    const latest = rows.length ? rows[rows.length - 1].nota : null;
                    const prev   = rows.length > 1 ? rows[rows.length - 2].nota : null;
                    const delta  = latest !== null && prev !== null ? latest - prev : null;
                    return (
                      <div key={k.id} className={`rounded-xl border p-4 flex flex-col gap-2 ${scoreBg(latest)}`}>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold leading-tight">{k.name}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            {delta !== null && (
                              <span className={`text-[10px] font-bold ${delta > 0 ? "text-emerald-400" : delta < 0 ? "text-destructive" : "text-muted-foreground"}`}>
                                {delta > 0 ? `+${delta}` : delta}
                              </span>
                            )}
                            <span className={`font-heading text-2xl font-bold ${scoreColor(latest)}`}>
                              {latest ?? "—"}
                            </span>
                          </div>
                        </div>
                        {k.consejo && <p className="text-[11px] text-muted-foreground leading-snug">{k.consejo}</p>}
                        {/* Mini progress over sessions */}
                        {rows.length > 0 && (
                          <div className="flex items-end gap-0.5 h-6 mt-1">
                            {rows.map((r, i) => (
                              <div
                                key={i}
                                className="flex-1 rounded-sm"
                                style={{
                                  height: `${Math.max(8, (r.nota / 100) * 24)}px`,
                                  background: r.nota >= 80 ? "oklch(0.55 0.18 155)" : r.nota >= 60 ? "oklch(0.78 0.18 85)" : "oklch(0.52 0.20 25)",
                                  opacity: 0.7,
                                }}
                                title={`Sesión ${r.sesion.numero}: ${r.nota}`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Habilidades */}
              <div>
                <h2 className="font-heading text-sm uppercase tracking-wider text-muted-foreground mb-3">Habilidades Tácticas</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {habilidades.map((k) => {
                    const rows = evalsByKpi.get(k.id) ?? [];
                    const latest = rows.length ? rows[rows.length - 1].nota : null;
                    const prev   = rows.length > 1 ? rows[rows.length - 2].nota : null;
                    const delta  = latest !== null && prev !== null ? latest - prev : null;
                    return (
                      <div key={k.id} className={`rounded-xl border p-4 flex flex-col gap-1.5 ${scoreBg(latest)}`}>
                        <div className="flex items-start justify-between gap-1">
                          <span className="text-xs font-semibold leading-tight">{k.name}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            {delta !== null && (
                              <span className={`text-[10px] font-bold ${delta > 0 ? "text-emerald-400" : delta < 0 ? "text-destructive" : "text-muted-foreground"}`}>
                                {delta > 0 ? `+${delta}` : delta}
                              </span>
                            )}
                            <span className={`font-heading text-xl font-bold ${scoreColor(latest)}`}>
                              {latest ?? "—"}
                            </span>
                          </div>
                        </div>
                        {rows.length > 0 && (
                          <div className="flex items-end gap-0.5 h-4 mt-0.5">
                            {rows.map((r, i) => (
                              <div
                                key={i}
                                className="flex-1 rounded-sm"
                                style={{
                                  height: `${Math.max(4, (r.nota / 100) * 16)}px`,
                                  background: r.nota >= 80 ? "oklch(0.55 0.18 155)" : r.nota >= 60 ? "oklch(0.78 0.18 85)" : "oklch(0.52 0.20 25)",
                                  opacity: 0.7,
                                }}
                                title={`Sesión ${r.sesion.numero}: ${r.nota}`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Aparte */}
              <div>
                <h2 className="font-heading text-sm uppercase tracking-wider text-muted-foreground mb-3">Métricas Generales</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  {aparte.map((k) => {
                    const rows = evalsByKpi.get(k.id) ?? [];
                    const latest = rows.length ? rows[rows.length - 1].nota : null;
                    return (
                      <div key={k.id} className={`rounded-xl border p-4 flex flex-col gap-1 ${scoreBg(latest)}`}>
                        <span className="text-xs font-semibold">{k.name}</span>
                        <span className={`font-heading text-2xl font-bold ${scoreColor(latest)}`}>{latest ?? "—"}</span>
                        {k.descripcion && <p className="text-[10px] text-muted-foreground leading-snug line-clamp-2">{k.descripcion}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Evaluations history table */}
              <Card>
                <CardHeader>
                  <CardTitle className="font-heading text-base">Evaluaciones publicadas</CardTitle>
                  <CardDescription>Notas cargadas por instructores y mando — solo sesiones publicadas.</CardDescription>
                </CardHeader>
                <CardContent>
                  {evalsByKpi.size === 0 ? (
                    <p className="text-sm text-muted-foreground">Aún no hay evaluaciones publicadas para tu perfil.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/8 text-left text-xs uppercase tracking-wider text-muted-foreground">
                            <th className="pb-2 pr-4">Sesión</th>
                            <th className="pb-2 pr-4">Fecha</th>
                            <th className="pb-2 pr-4">KPI</th>
                            <th className="pb-2 text-right">Nota</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {[...evalsByKpi.entries()].flatMap(([kpiId, rows]) =>
                            rows.map((r, i) => {
                              const kpi = kpis.find(k => k.id === kpiId);
                              return (
                                <tr key={`${kpiId}-${i}`}>
                                  <td className="py-2 pr-4 text-muted-foreground">#{r.sesion.numero}</td>
                                  <td className="py-2 pr-4 text-muted-foreground">
                                    {new Date(r.sesion.fecha + "T00:00:00").toLocaleDateString("es-PA", { day: "numeric", month: "short" })}
                                  </td>
                                  <td className="py-2 pr-4 font-medium">{kpi?.name ?? kpiId}</td>
                                  <td className={`py-2 text-right font-bold font-heading ${scoreColor(r.nota)}`}>{r.nota}</td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* ── QUIZZES TAB ── */}
        <TabsContent value="quizzes" className="mt-5 flex flex-col gap-6">
          <TrainingStatsCard stats={stats} />
          <LeaderboardCard entries={leaderboard} />
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-base">Quizzes disponibles</CardTitle>
                <CardDescription>Aprobar (≥70%) por primera vez te da un bono automático de créditos.</CardDescription>
              </CardHeader>
              <CardContent>
                <QuizList quizzes={quizzes} attempts={attempts} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-base">Mis intentos</CardTitle>
                <CardDescription>Historial de todos tus quizzes rendidos.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {attempts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Todavía no rendiste ningún quiz.</p>
                ) : (
                  attempts.map((a) => (
                    <div key={a.id} className="flex items-center justify-between gap-2 rounded-md border border-border/60 p-2.5 text-sm">
                      <span className="font-medium">{a.quiz?.title ?? "Quiz"}</span>
                      <div className="flex items-center gap-2">
                        <Badge className={a.score / a.total >= 0.7 ? "bg-emerald-500/15 text-emerald-400" : "bg-destructive/15 text-destructive"} variant="secondary">
                          {a.score}/{a.total}
                        </Badge>
                        <span className="text-xs text-muted-foreground">{formatDateTime(a.completed_at)}</span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── HISTORIAL TAB ── */}
        <TabsContent value="historial" className="mt-5 flex flex-col gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="font-heading text-base">Mi hoja de vida</CardTitle>
                <CardDescription>Evaluaciones cargadas por instructores y mando, por módulo.</CardDescription>
              </div>
              <Button size="sm" variant="outline" asChild>
                <Link href="/entrenamiento/hoja-de-vida">Ver / exportar PDF</Link>
              </Button>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {evaluations.length === 0 ? (
                <p className="text-sm text-muted-foreground">Todavía no tenés evaluaciones cargadas.</p>
              ) : (
                evaluations.map((e) => (
                  <div key={e.id} className="rounded-md border border-border/60 p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{(e as unknown as { skill?: { name: string } }).skill?.name ?? "—"}</span>
                      <Badge className={RESULT_BADGE[e.result]} variant="secondary">{RESULT_LABEL[e.result]}</Badge>
                      {e.score != null && <span className="text-muted-foreground">Puntaje: {e.score}</span>}
                    </div>
                    {e.notes && <p className="mt-1 text-muted-foreground">{e.notes}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(e.evaluated_at)}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-base">Material de estudio</CardTitle>
              <CardDescription>Biblioteca compartida del clan — cursos, manuales, exámenes.</CardDescription>
            </CardHeader>
            <CardContent>
              <MaterialsList materials={materials} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
