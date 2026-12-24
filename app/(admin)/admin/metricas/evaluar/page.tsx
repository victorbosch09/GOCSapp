import type { Metadata } from "next";
import { requireInstructorOrStaff } from "@/lib/data/profile";
import { getSesiones, getEvaluadorSesion } from "@/lib/data/metricas";
import { HojaEvaluadorClient } from "@/components/metricas/hoja-evaluador-client";
import { PageHeader } from "@/components/portal/page-header";
import { formatDate } from "@/lib/format";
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
      <div className="flex flex-col gap-6">
        <PageHeader area="mando" title="Hoja del evaluador" description="Elige la sesión que vas a evaluar." />
        {activas.length === 0 ? (
          <p className="rounded-2xl bg-card p-5 text-muted-foreground">
            No hay sesiones abiertas ahora mismo. El mando debe abrir una sesión primero.
          </p>
        ) : (
          <ul className="grid gap-3">
            {activas.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 rounded-2xl bg-card p-5">
                <div>
                  <p className="font-heading text-lg">Sesión {s.numero}: {s.tema}</p>
                  <p className="text-sm text-muted-foreground">{formatDate(s.fecha.slice(0, 10) + "T12:00:00")}</p>
                </div>
                <Button asChild>
                  <Link href={`/admin/metricas/evaluar?sesion=${s.id}`}>Abrir</Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const { sesion, profiles, kpis, evals, participantes } = await getEvaluadorSesion(sesionId);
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
      participantes={participantes as any[]}
    />
  );
}
