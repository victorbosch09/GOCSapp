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
import { PageHeader } from "@/components/portal/page-header";
import { StatGrid } from "@/components/portal/stat-grid";
import { KpiCard } from "@/components/metricas/kpi-card";
import { NOTA_TEXT } from "@/components/metricas/nota-badge";
import { colorNota } from "@/lib/metrics/calcular";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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

/** Próxima sesión del calendario de métricas. Si no hay dato, null. */
async function getNextSession() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any;
  const { data } = await admin
    .from("sesiones_entrenamiento")
    .select("numero, fecha, tema")
    .in("estado", ["programada", "abierta"])
    .gte("fecha", new Date().toISOString().slice(0, 10))
    .order("fecha")
    .limit(1);
  return (data?.[0] ?? null) as { numero: number; fecha: string; tema: string } | null;
}

function shortDate(fecha: string) {
  return new Date(fecha + "T12:00:00").toLocaleDateString("es-PA", { day: "numeric", month: "short" });
}

export default async function EntrenamientoPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [stats, evaluations, materials, quizzes, attempts, leaderboard, kpiData, nextSession] = await Promise.all([
    getOwnTrainingStats(),
    getOwnEvaluations(),
    getTrainingMaterials(),
    getQuizzes(),
    getOwnQuizAttempts(),
    getQuizLeaderboard(),
    user ? getOwnKpiData(user.id) : Promise.resolve({ kpis: [] as KpiRow[], evalsByKpi: new Map<string, EvalRow[]>() }),
    getNextSession(),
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

  const completadas = new Set([...evalsByKpi.values()].flat().map((e) => e.sesion.numero)).size;

  function kpiProps(k: KpiRow) {
    const rows = evalsByKpi.get(k.id) ?? [];
    const latest = rows.length ? rows[rows.length - 1].nota : null;
    const prev = rows.length > 1 ? rows[rows.length - 2].nota : null;
    return {
      nombre: k.name,
      nota: latest,
      delta: latest !== null && prev !== null ? latest - prev : null,
      historial: rows.map((r) => ({ nota: r.nota, numero: r.sesion.numero })),
    };
  }

  return (
    <div className="flex flex-col gap-7">
      <PageHeader
        title="Métricas y entrenamiento"
        description="KPIs tácticos evaluados por instructores: 13 sesiones del primer trimestre de 2027."
      />

      <Tabs defaultValue="kpis">
        <TabsList>
          <TabsTrigger value="kpis">Mis KPIs</TabsTrigger>
          <TabsTrigger value="quizzes">Quizzes</TabsTrigger>
          <TabsTrigger value="historial">Historial</TabsTrigger>
          <Link
            href="/entrenamiento/metricas"
            className="inline-flex min-h-10 flex-none items-center rounded-full bg-card px-4 text-[0.93rem] whitespace-nowrap text-muted-foreground hover:text-foreground"
          >
            Nota y plan de la semana
          </Link>
        </TabsList>

        {/* ── KPIs TAB ── */}
        <TabsContent value="kpis" className="mt-5 flex flex-col gap-8">
          {kpis.length === 0 ? (
            <Card>
              <CardContent className="py-8">
                <p className="text-muted-foreground">
                  El sistema de KPIs estará disponible a partir del <strong className="text-foreground">5 de enero de 2027</strong>, con la primera evaluación.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <StatGrid
                stats={[
                  {
                    value: notaGeneral ?? "–",
                    label:
                      completedFundamentos.length < 5
                        ? `Nota general. ${5 - completedFundamentos.length === 1 ? "Falta 1 fundamento" : `Faltan ${5 - completedFundamentos.length} fundamentos`} por evaluar`
                        : "Nota general, promedio de los 5 fundamentos",
                  },
                  { value: `${completadas}/${totalSesiones}`, label: "Sesiones completadas del trimestre" },
                  nextSession
                    ? { value: shortDate(nextSession.fecha), label: `Próxima sesión: ${nextSession.tema}` }
                    : { value: "–", label: "Sin próxima sesión programada" },
                ]}
              />

              <section>
                <h2 className="section-header">Fundamentos</h2>
                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
                  {fundamentos.map((k) => <KpiCard key={k.id} {...kpiProps(k)} texto={k.consejo} />)}
                </div>
              </section>

              <section>
                <h2 className="section-header">Habilidades tácticas</h2>
                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  {habilidades.map((k) => <KpiCard key={k.id} {...kpiProps(k)} />)}
                </div>
              </section>

              <section>
                <h2 className="section-header">Métricas generales</h2>
                <div className="grid gap-3.5 sm:grid-cols-3">
                  {aparte.map((k) => <KpiCard key={k.id} {...kpiProps(k)} texto={k.descripcion} />)}
                </div>
              </section>

              <Card>
                <CardHeader>
                  <CardTitle>Evaluaciones publicadas</CardTitle>
                  <CardDescription>Notas cargadas por instructores y mando. Solo sesiones publicadas.</CardDescription>
                </CardHeader>
                <CardContent>
                  {evalsByKpi.size === 0 ? (
                    <p className="text-sm text-muted-foreground">Aún no hay evaluaciones publicadas para tu perfil.</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Sesión</TableHead>
                          <TableHead>Fecha</TableHead>
                          <TableHead>KPI</TableHead>
                          <TableHead className="text-right">Nota</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[...evalsByKpi.entries()].flatMap(([kpiId, rows]) =>
                          rows.map((r, i) => (
                            <TableRow key={`${kpiId}-${i}`}>
                              <TableCell>#{r.sesion.numero}</TableCell>
                              <TableCell className="text-muted-foreground">{shortDate(r.sesion.fecha)}</TableCell>
                              <TableCell className="whitespace-normal">{kpis.find((k) => k.id === kpiId)?.name ?? kpiId}</TableCell>
                              <TableCell className={`text-right font-semibold tabular-nums ${NOTA_TEXT[colorNota(r.nota)]}`}>{r.nota}</TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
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
                <CardTitle>Quizzes disponibles</CardTitle>
                <CardDescription>Aprobar (≥70%) por primera vez te da un bono automático de créditos.</CardDescription>
              </CardHeader>
              <CardContent>
                <QuizList quizzes={quizzes} attempts={attempts} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Mis intentos</CardTitle>
                <CardDescription>Historial de todos tus quizzes rendidos.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col">
                {attempts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Todavía no rendiste ningún quiz.</p>
                ) : (
                  attempts.map((a) => (
                    <div key={a.id} className="flex items-center justify-between gap-3 border-t border-border py-3 text-sm first:border-0 first:pt-0">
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
                <CardTitle>Mi hoja de vida</CardTitle>
                <CardDescription>Evaluaciones cargadas por instructores y mando, por módulo.</CardDescription>
              </div>
              <Button size="sm" variant="outline" asChild>
                <Link href="/entrenamiento/hoja-de-vida">Ver / exportar PDF</Link>
              </Button>
            </CardHeader>
            <CardContent className="flex flex-col">
              {evaluations.length === 0 ? (
                <p className="text-sm text-muted-foreground">Todavía no tienes evaluaciones cargadas.</p>
              ) : (
                evaluations.map((e) => (
                  <div key={e.id} className="border-t border-border py-3 text-sm first:border-0 first:pt-0">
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
              <CardTitle>Material de estudio</CardTitle>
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
