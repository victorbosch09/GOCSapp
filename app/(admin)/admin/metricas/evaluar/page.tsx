import type { Metadata } from "next";
import { requireInstructorOrStaff } from "@/lib/data/profile";
import { getSesiones, getEvaluadorSesion } from "@/lib/data/metricas";
import { HojaEvaluadorClient } from "@/components/metricas/hoja-evaluador-client";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hoja del evaluador — G.O.C.S." };

export default async function EvaluarPage({
  searchParams,
}: {
  searchParams: Promise<{ sesion?: string }>;
}) {
  await requireInstructorOrStaff();
  const { sesion: sesionId } = await searchParams;

  const sesiones = await getSesiones();
  const activas = sesiones.filter((s) => s.estado === "abierta" || s.estado === "en_revision");

  if (!sesionId) {
    return (
      <div className="max-w-lg mx-auto space-y-4 py-6 px-4">
        <h1 className="font-heading text-2xl">Hoja del evaluador</h1>
        {activas.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-muted-foreground text-sm">
              No hay sesiones abiertas ahora mismo. El mando debe abrir una sesión primero.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3">
            {activas.map((s) => (
              <Card key={s.id}>
                <CardContent className="pt-4 pb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-sm">Sesión {s.numero}: {s.tema}</p>
                    <p className="text-xs text-muted-foreground">{s.fecha}</p>
                  </div>
                  <Button asChild size="sm">
                    <Link href={`/admin/metricas/evaluar?sesion=${s.id}`}>Abrir</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  const { sesion, profiles, kpis, evals } = await getEvaluadorSesion(sesionId);
  if (!sesion) {
    return <div className="p-6 text-muted-foreground">Sesión no encontrada.</div>;
  }

  const kpiCodigos: string[] = (sesion.sesion_kpis ?? []).map((sk: any) => sk.kpi_codigo);
  // Si la sesión no tiene KPIs específicos asignados, mostrar todos los activos
  const kpisActivos = kpiCodigos.length > 0
    ? kpis.filter((k: any) => kpiCodigos.includes(k.codigo))
    : kpis;

  return (
    <HojaEvaluadorClient
      sesion={sesion}
      profiles={profiles as any[]}
      kpis={kpisActivos as any[]}
      evals={evals as any[]}
    />
  );
}
