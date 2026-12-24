import type { Metadata } from "next";
import { getOwnMetricas, getKpis } from "@/lib/data/metricas";
import { colorNota, labelNota } from "@/lib/metrics/calcular";
import Link from "next/link";
import { PageHeader } from "@/components/portal/page-header";
import { NOTA_TEXT, NotaCircle } from "@/components/metricas/nota-badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mis Métricas — G.O.C.S." };

const GRUPO_LABEL: Record<string, string> = {
  fundamentos: "Fundamentos",
  habilidades: "Habilidades",
  aparte: "Indicadores adicionales",
};

const FUNDAMENTO_DESEMPATE = ["control_fuego", "decision", "comunicacion", "disciplina_tiro", "trc"];

export default async function MisMetricasPage() {
  const [data, kpis] = await Promise.all([getOwnMetricas(), getKpis()]);

  if (!data) return <div className="p-6 text-muted-foreground">Sin acceso.</div>;

  const { ultimasNotas, notaGeneral } = data;

  const fundamentos = kpis.filter((k) => k.grupo === "fundamentos");
  const habilidades = kpis.filter((k) => k.grupo === "habilidades");

  // Plan de semana: fundamento más bajo + habilidad más baja
  const fundConNota = fundamentos
    .map((k) => ({ kpi: k, nota: ultimasNotas[k.codigo]?.nota ?? null }))
    .filter((f) => f.nota !== null) as { kpi: typeof fundamentos[0]; nota: number }[];

  let planFundamento: (typeof fundamentos[0] & { nota: number }) | null = null;
  if (fundConNota.length > 0) {
    const minNota = Math.min(...fundConNota.map((f) => f.nota));
    const empates = fundConNota.filter((f) => f.nota === minNota);
    if (empates.length === 1) {
      planFundamento = { ...empates[0].kpi, nota: empates[0].nota };
    } else {
      const ordered = FUNDAMENTO_DESEMPATE.map((c) => empates.find((e) => e.kpi.codigo === c)).find(Boolean);
      if (ordered) planFundamento = { ...ordered.kpi, nota: ordered.nota };
    }
  }

  const habConNota = habilidades
    .map((k) => ({ kpi: k, nota: ultimasNotas[k.codigo]?.nota ?? null, fecha: ultimasNotas[k.codigo]?.fecha }))
    .filter((h) => h.nota !== null) as { kpi: typeof habilidades[0]; nota: number; fecha: string }[];

  let planHabilidad: (typeof habilidades[0] & { nota: number }) | null = null;
  if (habConNota.length > 0) {
    const minNota = Math.min(...habConNota.map((h) => h.nota));
    const minHabs = habConNota.filter((h) => h.nota === minNota);
    // En empate: la evaluada más recientemente
    minHabs.sort((a, b) => (b.fecha > a.fecha ? 1 : -1));
    planHabilidad = { ...minHabs[0].kpi, nota: minHabs[0].nota };
  }

  const grupos = ["fundamentos", "habilidades", "aparte"] as const;

  const plan = [planFundamento, planHabilidad].filter((k) => k !== null);
  const tab = "inline-flex min-h-10 flex-none items-center rounded-full px-4 text-[0.93rem] whitespace-nowrap";

  return (
    <div className="flex flex-col gap-7">
      <PageHeader
        title="Métricas y entrenamiento"
        description="KPIs tácticos evaluados por instructores: 13 sesiones del primer trimestre de 2027."
      />

      <nav aria-label="Secciones de métricas" className="flex gap-2 overflow-x-auto">
        <span aria-current="page" className={`${tab} bg-foreground font-semibold text-background`}>Nota y plan de la semana</span>
        <Link href="/entrenamiento" className={`${tab} bg-card text-muted-foreground hover:text-foreground`}>KPIs, quizzes e historial</Link>
      </nav>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)]">
        <section className="sup-hueso flex flex-col items-center gap-2 rounded-2xl p-6 text-center">
          <NotaCircle nota={notaGeneral} />
          <h2 className="mt-2 text-[2.1rem] leading-none">Nota general</h2>
          <p className={`font-semibold ${NOTA_TEXT[colorNota(notaGeneral)]}`}>
            {notaGeneral !== null ? labelNota(notaGeneral) : "En evaluación"}
          </p>
        </section>

        <Card>
          <CardHeader>
            <CardTitle className="text-[2.1rem]!">Tu plan esta semana</CardTitle>
            <CardDescription>
              {plan.length > 0 ? "Dos cosas por mejorar, no dieciséis." : "Tu plan aparece cuando tengas tus primeras notas."}
            </CardDescription>
          </CardHeader>
          {plan.length > 0 && (
            <CardContent>
              <ul className="divide-y divide-border border-t border-border">
                {plan.map((k) => (
                  <li key={k.codigo} className="flex items-start gap-5 py-4">
                    <NotaNum nota={k.nota} className="w-16 text-[3rem]!" />
                    <div>
                      <p className="text-lg font-semibold">{k.nombre}</p>
                      {k.consejo && <p className="text-muted-foreground">{k.consejo}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          )}
        </Card>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {grupos.map((grupo) => {
          const kpisGrupo = kpis.filter((k) => k.grupo === grupo);
          if (kpisGrupo.length === 0) return null;
          return (
            <section key={grupo}>
              <h2 className="section-header">{GRUPO_LABEL[grupo]}</h2>
              <ul className="divide-y divide-border rounded-2xl bg-card px-5 py-1.5">
                {kpisGrupo.map((kpi) => {
                  const entry = ultimasNotas[kpi.codigo];
                  return (
                    <li key={kpi.codigo} className="flex items-center gap-4 py-3">
                      <NotaNum nota={entry?.nota ?? null} className="w-13 text-[2.1rem]!" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{kpi.nombre}</p>
                        <p className="text-sm text-muted-foreground">{entry ? labelNota(entry.nota) : "Aún no evaluado"}</p>
                        {kpi.descripcion && <p className="text-sm text-muted-foreground">{kpi.descripcion}</p>}
                      </div>
                      {entry?.fecha && (
                        <span className="shrink-0 text-sm text-muted-foreground" title="Última medición">
                          {new Date(entry.fecha.slice(0, 10) + "T12:00:00").toLocaleDateString("es-PA", { day: "numeric", month: "short" })}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      {kpis.length === 0 && (
        <p className="rounded-2xl bg-card p-5 text-muted-foreground">Aún no tienes notas. La primera evaluación es el 5 de enero.</p>
      )}
    </div>
  );
}

function NotaNum({ nota, className }: { nota: number | null; className?: string }) {
  return (
    <span className={`font-heading shrink-0 leading-none! tabular-nums ${NOTA_TEXT[colorNota(nota)]} ${className ?? ""}`}>{nota ?? "–"}</span>
  );
}
