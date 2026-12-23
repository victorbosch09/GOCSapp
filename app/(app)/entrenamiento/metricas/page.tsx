import type { Metadata } from "next";
import { getOwnMetricas, getKpis } from "@/lib/data/metricas";
import { getCurrentProfile } from "@/lib/data/profile";
import { colorNota, labelNota } from "@/lib/metrics/calcular";
import { NotaBadge, NotaCircle } from "@/components/metricas/nota-badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";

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

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-4 px-4">
      {/* Nota general */}
      <Card>
        <CardContent className="pt-6 flex items-center gap-6">
          <NotaCircle nota={notaGeneral} />
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Nota general</p>
            <p className="font-heading text-3xl">
              {notaGeneral !== null ? notaGeneral : "En evaluación"}
            </p>
            {notaGeneral !== null && (
              <p className="text-sm text-muted-foreground">{labelNota(notaGeneral)}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Plan de la semana */}
      {(planFundamento || planHabilidad) && (
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-base">Tu plan esta semana</CardTitle>
            <CardDescription>Dos cosas por mejorar, no dieciséis.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {planFundamento && (
              <div className="rounded-lg border border-border/60 p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">{planFundamento.nombre}</span>
                  <NotaBadge nota={planFundamento.nota} size="sm" />
                </div>
                {planFundamento.consejo && (
                  <p className="text-xs text-muted-foreground">{planFundamento.consejo}</p>
                )}
              </div>
            )}
            {planHabilidad && (
              <div className="rounded-lg border border-border/60 p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">{planHabilidad.nombre}</span>
                  <NotaBadge nota={planHabilidad.nota} size="sm" />
                </div>
                {planHabilidad.consejo && (
                  <p className="text-xs text-muted-foreground">{planHabilidad.consejo}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* KPI por grupo */}
      {grupos.map((grupo) => {
        const kpisGrupo = kpis.filter((k) => k.grupo === grupo);
        if (kpisGrupo.length === 0) return null;
        return (
          <div key={grupo}>
            <h2 className="font-heading text-lg mb-3">{GRUPO_LABEL[grupo]}</h2>
            <div className="grid gap-2">
              {kpisGrupo.map((kpi) => {
                const entry = ultimasNotas[kpi.codigo];
                return (
                  <Card key={kpi.codigo}>
                    <CardContent className="pt-4 pb-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{kpi.nombre}</p>
                          {entry?.fecha && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Última medición: {formatDate(entry.fecha)}
                            </p>
                          )}
                          {!entry && (
                            <p className="text-xs text-muted-foreground mt-0.5">Aún no evaluado</p>
                          )}
                          {kpi.descripcion && (
                            <p className="text-xs text-muted-foreground/70 mt-1 line-clamp-2">{kpi.descripcion}</p>
                          )}
                        </div>
                        <NotaBadge nota={entry?.nota ?? null} size="sm" />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      })}

      {kpis.length === 0 && (
        <Card>
          <CardContent className="pt-6 text-center text-muted-foreground">
            Aún no tienes notas. La primera evaluación es el 5 de enero.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
