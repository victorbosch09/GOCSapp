"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { MetricasSnapshot } from "@/lib/data/metricas";
import Link from "next/link";

function scoreColor(nota: number | null): string {
  if (nota === null) return "text-muted-foreground";
  if (nota >= 80) return "text-emerald-400";
  if (nota >= 60) return "text-amber-400";
  return "text-destructive";
}

function scoreBadge(nota: number | null): string {
  if (nota === null) return "bg-muted text-muted-foreground";
  if (nota >= 80) return "bg-emerald-500/15 text-emerald-400";
  if (nota >= 60) return "bg-amber-500/15 text-amber-400";
  return "bg-destructive/15 text-destructive";
}

export function MetricasCard({ snapshot }: { snapshot: MetricasSnapshot }) {
  const { nota_general, en_evaluacion, fundamentos, primera_sesion } = snapshot;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Mis Métricas</CardTitle>
          <Link href="/entrenamiento" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
            Ver todo →
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Overall score */}
        <div className="flex items-center gap-3">
          <div className={`font-heading text-3xl font-bold ${scoreColor(nota_general)}`}>
            {en_evaluacion ? "—" : nota_general}
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-medium">Nota general</span>
            {en_evaluacion ? (
              <span className="text-xs text-muted-foreground">En evaluación</span>
            ) : (
              <Badge variant="secondary" className={`text-xs w-fit ${nota_general !== null ? scoreBadge(nota_general) : ""}`}>
                {nota_general !== null && nota_general >= 80 ? "Listo" : nota_general !== null && nota_general >= 60 ? "Mejorando" : "Refuerzo"}
              </Badge>
            )}
          </div>
        </div>

        {/* Fundamentos row */}
        {fundamentos.length > 0 && (
          <div className="grid grid-cols-5 gap-1">
            {fundamentos.map((f) => (
              <div key={f.code} className="flex flex-col items-center gap-0.5">
                <span className={`text-sm font-semibold ${scoreColor(f.nota)}`}>
                  {f.nota ?? "—"}
                </span>
                <span className="text-[9px] text-muted-foreground leading-tight text-center truncate w-full">{f.name}</span>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {fundamentos.length === 0 && primera_sesion && (
          <p className="text-xs text-muted-foreground">
            Aún no tienes notas. La primera evaluación es el{" "}
            {new Date(primera_sesion.fecha + "T00:00:00").toLocaleDateString("es-PA", {
              day: "numeric",
              month: "long",
            })}
            {" "}— {primera_sesion.tema}.
          </p>
        )}

        {fundamentos.length === 0 && !primera_sesion && (
          <p className="text-xs text-muted-foreground">El calendario de sesiones será publicado pronto.</p>
        )}
      </CardContent>
    </Card>
  );
}
