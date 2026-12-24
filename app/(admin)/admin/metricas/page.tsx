import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import { requireCommandStaff } from "@/lib/data/profile";
import { getSesiones, getAllMetricasForAdmin } from "@/lib/data/metricas";
import { colorNota, labelNota } from "@/lib/metrics/calcular";
import { NOTA_TEXT } from "@/components/metricas/nota-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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

  const abierta = sesiones.find((x) => x.estado === "abierta") ?? sesiones.find((x) => x.estado === "en_revision");

  return (
    <div className="flex flex-col gap-7">
      <PageHeader area="mando" title="Métricas de entrenamiento" description="Sesiones 2027. Programada, abierta, en revisión y publicada.">
        {abierta && (
          <Button asChild>
            <Link href={`/admin/metricas/evaluar?sesion=${abierta.id}`}>Evaluar sesión {abierta.numero}</Link>
          </Button>
        )}
      </PageHeader>

      {alertas.length > 0 && (
        <section className="sup-rojo flex flex-col gap-x-10 gap-y-3 rounded-2xl p-5 lg:flex-row lg:items-center">
          <div className="shrink-0">
            <h2 className="text-[1.65rem] leading-none">Operadores con nota roja</h2>
            <p>Considera asignarles un tutor.</p>
          </div>
          <ul className="flex flex-wrap gap-x-8 gap-y-1.5">
            {alertas.map((a, i) => (
              <li key={i}><strong>{a.callsign}</strong>: {a.kpi}</li>
            ))}
          </ul>
        </section>
      )}

      {profiles.length > 0 && kpis.length > 0 && (
        <section>
          <h2 className="section-header mb-1!">Notas por operador</h2>
          <p className="mb-4 text-sm text-muted-foreground">Última nota publicada de cada fundamento.</p>

          <div className="hidden rounded-2xl bg-card px-5 py-3 md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Operador</TableHead>
                  {fundamentos.map((k: { codigo: string; nombre: string }) => <TableHead key={k.codigo}>{k.nombre}</TableHead>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((p: { id: string; callsign: string | null }) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-semibold">{p.callsign ?? "—"}</TableCell>
                    {fundamentos.map((k: { codigo: string }) => (
                      <TableCell key={k.codigo}><Nota nota={byProfile[p.id]?.[k.codigo] ?? null} /></TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* En el teléfono, una tarjeta por operador para no esconder columnas */}
          <ul className="flex flex-col gap-2.5 md:hidden">
            {profiles.map((p: { id: string; callsign: string | null }) => (
              <li key={p.id} className="rounded-2xl bg-card p-4">
                <p className="mb-2 font-semibold">{p.callsign ?? "—"}</p>
                <dl className="grid grid-cols-3 gap-x-3 gap-y-2.5">
                  {fundamentos.map((k: { codigo: string; nombre: string }) => (
                    <div key={k.codigo} className="flex flex-col-reverse justify-end">
                      <dt className="text-xs text-muted-foreground">{k.nombre}</dt>
                      <dd><Nota nota={byProfile[p.id]?.[k.codigo] ?? null} /></dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="section-header">Calendario de sesiones</h2>
        {sesiones.length === 0 ? (
          <p className="rounded-2xl bg-card p-5 text-muted-foreground">No hay sesiones cargadas.</p>
        ) : (
          <ul className="divide-y divide-border rounded-2xl bg-card px-5 py-1.5">
            {sesiones.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-5 gap-y-2.5 py-3.5">
                <span className={`font-heading w-9 text-[2.4rem]! leading-none! tabular-nums ${s.estado === "programada" ? "text-muted-foreground" : ""}`}>{s.numero}</span>
                <div className="min-w-0 flex-1 basis-52">
                  <p className="font-semibold">
                    {s.tema}
                    {s.tipo === "evaluacion" && <span className="ml-1.5 text-blue-400">Evaluación</span>}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(s.fecha.slice(0, 10) + "T12:00:00")}
                    {s.ejercicio && `. ${s.ejercicio}${s.tiempo_meta ? `, meta ${s.tiempo_meta} s` : ""}`}
                  </p>
                </div>
                <Badge className={ESTADO_BADGE[s.estado] ?? ""} variant="secondary">{ESTADO_LABEL[s.estado] ?? s.estado}</Badge>
                <div className="flex justify-end gap-2 sm:min-w-52">
                  {(s.estado === "abierta" || s.estado === "en_revision") && (
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/admin/metricas/evaluar?sesion=${s.id}`}>Evaluar</Link>
                    </Button>
                  )}
                  <SessionEstadoForm sesionId={s.id} estadoActual={s.estado} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Nota({ nota }: { nota: number | null }) {
  return (
    <span className={`font-heading text-[1.75rem]! leading-none! tabular-nums ${NOTA_TEXT[colorNota(nota)]}`} title={labelNota(nota)}>
      {nota ?? "–"}
    </span>
  );
}
