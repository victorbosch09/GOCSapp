import type { Metadata } from "next";
import { requireCommandStaff } from "@/lib/data/profile";
import { getSesiones, getAllMetricasForAdmin, getKpis } from "@/lib/data/metricas";
import { colorNota } from "@/lib/metrics/calcular";
import { NotaBadge } from "@/components/metricas/nota-badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import { SessionEstadoForm } from "@/components/metricas/sesion-estado-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel de Métricas — Mando G.O.C.S." };

const ESTADO_BADGE: Record<string, string> = {
  programada: "bg-muted/40 text-muted-foreground",
  abierta: "bg-blue-500/15 text-blue-400",
  en_revision: "bg-amber-500/15 text-amber-400",
  publicada: "bg-emerald-500/15 text-emerald-400",
  cancelada: "bg-red-500/15 text-red-400",
};

const ESTADO_LABEL: Record<string, string> = {
  programada: "Programada",
  abierta: "Abierta",
  en_revision: "En revisión",
  publicada: "Publicada",
  cancelada: "Cancelada",
};

export default async function AdminMetricasPage() {
  await requireCommandStaff();
  const [sesiones, { profiles, byProfile, kpis }] = await Promise.all([
    getSesiones(),
    getAllMetricasForAdmin(),
  ]);

  const fundamentos = kpis.filter((k: { grupo: string }) => k.grupo === "fundamentos");

  // Detectar operadores con 2 notas consecutivas en rojo en el mismo KPI
  // (simplificado: nota actual < 60)
  const alertas: { callsign: string; kpi: string }[] = [];
  for (const p of profiles) {
    for (const kpi of kpis.filter((k: { grupo: string }) => k.grupo === "fundamentos")) {
      const nota = byProfile[p.id]?.[kpi.codigo];
      if (nota !== undefined && nota < 60) {
        alertas.push({ callsign: p.callsign ?? p.id, kpi: kpi.nombre });
      }
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl">Métricas de entrenamiento</h1>
        <p className="text-muted-foreground">Sesiones 2027 · Panel del mando.</p>
      </div>

      {/* Alertas */}
      {alertas.length > 0 && (
        <Card className="border-red-500/30">
          <CardHeader>
            <CardTitle className="font-heading text-base text-red-400">Operadores con nota roja</CardTitle>
            <CardDescription>Considera asignarles un tutor.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1 text-sm">
              {alertas.map((a, i) => (
                <li key={i} className="text-muted-foreground">
                  <span className="font-medium text-foreground">{a.callsign}</span> — {a.kpi}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Sesiones */}
      <div>
        <h2 className="font-heading text-lg mb-3">Calendario de sesiones</h2>
        <div className="grid gap-3">
          {sesiones.map((s) => (
            <Card key={s.id}>
              <CardContent className="pt-4 pb-4">
                <div className="flex items-start gap-4">
                  <div className="text-center min-w-[2.5rem]">
                    <span className="font-heading text-2xl text-muted-foreground">{s.numero}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-medium text-sm">{s.tema}</span>
                      <Badge className={ESTADO_BADGE[s.estado] ?? ""} variant="secondary">
                        {ESTADO_LABEL[s.estado] ?? s.estado}
                      </Badge>
                      {s.tipo === "evaluacion" && (
                        <Badge className="bg-purple-500/15 text-purple-400" variant="secondary">Evaluación</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{formatDate(s.fecha)}</p>
                    {s.ejercicio && (
                      <p className="text-xs text-muted-foreground">Ejercicio: {s.ejercicio} · Meta: {s.tiempo_meta}s</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {(s.estado === "abierta" || s.estado === "en_revision") && (
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/admin/metricas/evaluar?sesion=${s.id}`}>Evaluar</Link>
                      </Button>
                    )}
                    <SessionEstadoForm sesionId={s.id} estadoActual={s.estado} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Tabla de operadores por KPI */}
      {profiles.length > 0 && kpis.length > 0 && (
        <div>
          <h2 className="font-heading text-lg mb-3">Notas por operador</h2>
          <div className="overflow-x-auto rounded-lg border border-border/60">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border/60 bg-muted/20">
                  <th className="text-left p-3 font-medium">Operador</th>
                  {fundamentos.map((k: { codigo: string; nombre: string }) => (
                    <th key={k.codigo} className="p-3 font-medium text-center whitespace-nowrap">
                      {k.nombre}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {profiles.map((p: { id: string; callsign: string | null }) => (
                  <tr key={p.id} className="border-b border-border/40 hover:bg-muted/10">
                    <td className="p-3 font-medium">{p.callsign ?? "—"}</td>
                    {fundamentos.map((k: { codigo: string }) => {
                      const nota = byProfile[p.id]?.[k.codigo] ?? null;
                      return (
                        <td key={k.codigo} className="p-3 text-center">
                          <NotaBadge nota={nota} size="sm" />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
