import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import { StatGrid } from "@/components/portal/stat-grid";
import Link from "next/link";
import { getAllProfiles, getPayrollRuns, getAuditLog } from "@/lib/data/admin";
import { formatCredits, formatDateTime } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ApproveButton } from "@/components/admin/approve-button";

export const metadata: Metadata = { title: "Mando — G.O.C.S." };

const QUICK_ACTIONS = [
  { href: "/admin/organigrama", label: "Organigrama", desc: "Fotos y estructura de escuadras" },
  { href: "/admin/operaciones-masivas", label: "Operaciones en Lote", desc: "Módulos, bonos, sanciones a varios operadores" },
  { href: "/admin/contratos", label: "Registrar Contrato", desc: "Pago de bonos por operación" },
  { href: "/admin/nomina", label: "Ejecutar Nómina", desc: "Pago semanal de sueldos" },
  { href: "/admin/notificaciones", label: "Enviar Notificación", desc: "Avisos al clan" },
  { href: "/admin/sanciones", label: "Aplicar Sanción", desc: "Registro de faltas disciplinarias" },
  { href: "/admin/calendario", label: "Crear Evento", desc: "Eventos y operaciones del clan" },
  { href: "/admin/metricas/evaluar", label: "Evaluar sesión", desc: "Hoja del evaluador" },
];

export default async function AdminOverviewPage() {
  const [profiles, payrollRuns, audit] = await Promise.all([
    getAllProfiles(),
    getPayrollRuns(),
    getAuditLog(),
  ]);

  const pending = profiles.filter((p) => !p.approved);
  const activeCount = profiles.filter((p) => p.approved).length;
  const commandStaffCount = profiles.filter((p) => p.is_command_staff).length;
  const instructorCount = profiles.filter((p) => p.is_instructor).length;
  const lastRun = payrollRuns[0];
  const recentAudit = audit.slice(0, 6);

  return (
    <div className="flex flex-col gap-7">
      <PageHeader area="mando" title="Panel de Mando" description="Resumen operativo del G.O.C.S.">
        <Button asChild variant="outline"><Link href="/admin/notificaciones">Enviar notificación</Link></Button>
        <Button asChild><Link href="/admin/calendario">Crear evento</Link></Button>
      </PageHeader>

      <StatGrid
        stats={[
          { label: "Soldados activos", value: activeCount },
          { label: "Plana de mando", value: commandStaffCount },
          { label: "Pendientes de aprobación", value: pending.length },
          { label: "Instructores", value: instructorCount },
        ]}
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Postulaciones pendientes</CardTitle>
            <CardDescription>
              {pending.length === 0
                ? "Nadie espera aprobación."
                : `${pending.length} operador${pending.length !== 1 ? "es esperan" : " espera"} aprobación.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pending.length > 0 && (
              <ul className="divide-y divide-border">
                {pending.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                    <span className="font-semibold">{p.callsign}</span>
                    <ApproveButton profileId={p.id} />
                  </li>
                ))}
              </ul>
            )}
            <Button asChild variant="link" className="px-0!">
              <Link href="/admin/soldados">Ver todos los soldados</Link>
            </Button>
          </CardContent>
        </Card>

        <section className="sup-rojo flex flex-col gap-3 rounded-2xl p-5">
          <h2 className="text-[1.65rem] leading-none">Última nómina</h2>
          {lastRun ? (
            <>
              <p className="stat-number text-[4rem]! tabular-nums">{formatCredits(lastRun.total_amount)}</p>
              <p>
                {lastRun.profiles_paid} soldados pagados. {formatDateTime(lastRun.run_at)}
              </p>
            </>
          ) : (
            <p>Todavía no se ejecutó ninguna nómina.</p>
          )}
          <Button asChild className="mt-1 self-start">
            <Link href="/admin/nomina">Ir a nómina</Link>
          </Button>
        </section>
      </div>

      <section>
        <h2 className="section-header">Acciones rápidas</h2>
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {QUICK_ACTIONS.map((a) => (
            <Link key={a.href} href={a.href} className="rounded-2xl bg-card p-5 transition-colors hover:bg-secondary">
              <p className="font-semibold">{a.label}</p>
              <p className="text-sm text-muted-foreground">{a.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Actividad reciente</CardTitle>
          <CardDescription>Últimas acciones del mando.</CardDescription>
        </CardHeader>
        <CardContent>
          {recentAudit.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin actividad registrada.</p>
          ) : (
            <ul className="divide-y divide-border">
              {recentAudit.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 first:pt-0">
                  <span className="w-40 font-semibold break-words">{entry.action}</span>
                  <span className="min-w-48 flex-1 text-muted-foreground">{entry.detail ?? "—"}</span>
                  <span className="text-sm text-muted-foreground">{formatDateTime(entry.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
          <Button asChild variant="link" className="px-0!">
            <Link href="/admin/auditoria">Ver auditoría completa</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
