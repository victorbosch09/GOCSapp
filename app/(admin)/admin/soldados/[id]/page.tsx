import type { Metadata } from "next";
import { SoldadoControls } from "@/components/admin/soldados-table";
import { PageHeader } from "@/components/portal/page-header";
import { StatGrid } from "@/components/portal/stat-grid";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOperatorPortalData, getAllSkillsForAdmin, getOperatorEvaluations, getRanks } from "@/lib/data/admin";
import { requireCommandStaff } from "@/lib/data/profile";
import { formatCredits, formatDate, formatDateTime, rankLabel } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SkillEvalPanel } from "@/components/admin/skill-eval-panel";

export const metadata: Metadata = { title: "Portal del operador — Mando G.O.C.S." };

const TXN_BADGE: Record<string, string> = {
  Sueldo: "bg-emerald-500/15 text-emerald-400",
  Bono: "bg-emerald-500/15 text-emerald-400",
  "Compra Armamento": "bg-primary/15 text-foreground",
  "Compra Vehiculo": "bg-primary/15 text-foreground",
  "Venta Armamento": "bg-emerald-500/15 text-emerald-400",
  "Venta Vehiculo": "bg-emerald-500/15 text-emerald-400",
  Descuento: "bg-destructive/15 text-destructive",
  Sancion: "bg-destructive/15 text-destructive",
  "Ajuste Manual": "bg-muted text-muted-foreground",
};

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

export default async function AdminOperatorPortalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const me = await requireCommandStaff();
  const { id } = await params;
  const [data, allSkills, instructorEvals, ranks] = await Promise.all([
    getOperatorPortalData(id),
    getAllSkillsForAdmin(),
    getOperatorEvaluations(id),
    getRanks(),
  ]);

  if (!data.profile) notFound();
  const profile = data.profile;
  const lastSeen = (profile as unknown as { last_seen_at: string | null }).last_seen_at;

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-4 py-3">
        <p className="text-sm text-amber-500">
          Estás viendo el portal de <strong>{profile.callsign}</strong> como mando. Esto no es tu
          propio portal — tu información personal siempre está en{" "}
          <Link href="/dashboard" className="underline underline-offset-4">
            /dashboard
          </Link>
          .
        </p>
      </div>

      <PageHeader
        area="mando"
        title={profile.callsign}
        back={
          <Link href="/admin/soldados" className="mb-2 inline-block text-sm text-muted-foreground underline underline-offset-4">
            Volver al roster
          </Link>
        }
        description={
          <>
            {rankLabel(profile)}, {profile.squad ? `escuadra ${profile.squad}` : "sin escuadra"}
            {profile.is_command_staff ? ", mando" : ""}
            {profile.is_instructor ? ", instructor" : ""}. Última actividad:{" "}
            {lastSeen ? formatDateTime(lastSeen) : "sin registro"}
          </>
        }
      >
        <Badge variant={profile.approved ? "secondary" : "outline"}>{profile.approved ? "Aprobado" : "Pendiente"}</Badge>
      </PageHeader>

      <StatGrid
        stats={[
          { label: "Saldo actual", value: formatCredits(profile.cached_balance) },
          { label: "Sueldo semanal", value: formatCredits(profile.rank?.weekly_wage ?? 0) },
          { label: "Contratos", value: data.contracts.length },
          { label: "Rango", value: profile.rank?.abbreviation ?? "—" },
        ]}
      />

      <SoldadoControls profile={profile} ranks={ranks} currentProfileId={me.id} />

      <Card>
        <CardHeader>
          <CardTitle>Módulos y cursos</CardTitle>
          <CardDescription>
            Solo evaluaciones de instructores. Registra aprobaciones directamente aquí.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SkillEvalPanel
            profileId={id}
            allSkills={allSkills}
            evaluations={instructorEvals}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Movimientos</CardTitle>
          <CardDescription>Últimos {data.transactions.length} registrados.</CardDescription>
        </CardHeader>
        <CardContent>
          {data.transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin movimientos.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Detalle</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.transactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDate(t.created_at)}
                    </TableCell>
                    <TableCell>
                      <Badge className={TXN_BADGE[t.type] ?? ""} variant="secondary">
                        {t.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate">{t.detail ?? "—"}</TableCell>
                    <TableCell
                      className={`text-right font-medium tabular-nums ${
                        t.amount >= 0 ? "text-emerald-400" : "text-destructive"
                      }`}
                    >
                      {t.amount >= 0 ? "+" : ""}
                      {formatCredits(t.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Inventario</CardTitle>
            <CardDescription>Ítems comprados en la tienda.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col">
            {data.inventory.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin compras todavía.</p>
            ) : (
              data.inventory.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 border-t border-border py-3 text-sm first:border-0 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="font-medium">{item.item_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.item_category ?? item.item_table} · {formatDate(item.acquired_at)}
                    </p>
                  </div>
                  <span className="text-muted-foreground">{formatCredits(item.purchase_price)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contratos</CardTitle>
            <CardDescription>Bonos ganados por contrato.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col">
            {data.contracts.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin contratos todavía.</p>
            ) : (
              data.contracts.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 border-t border-border py-3 text-sm first:border-0 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-muted-foreground">{formatDate(c.contract_date)}</p>
                    {c.risk_level && <Badge variant="outline">Nivel {c.risk_level}</Badge>}
                  </div>
                  <span className="font-medium text-emerald-400">+{formatCredits(c.total_amount)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Hoja de vida</CardTitle>
            <CardDescription>Evaluaciones por módulo.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col">
            {data.evaluations.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin evaluaciones todavía.</p>
            ) : (
              data.evaluations.map((e) => (
                <div key={e.id} className="border-t border-border py-3 text-sm first:border-0 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{e.skill?.name ?? "—"}</span>
                    <Badge className={RESULT_BADGE[e.result]} variant="secondary">
                      {RESULT_LABEL[e.result]}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{formatDate(e.evaluated_at)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quizzes rendidos</CardTitle>
            <CardDescription>Historial de intentos (un solo intento por quiz).</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col">
            {data.quizAttempts.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin quizzes rendidos todavía.</p>
            ) : (
              data.quizAttempts.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-2 border-t border-border py-3 text-sm first:border-0 first:pt-0 last:pb-0"
                >
                  <span className="font-medium">{a.quiz?.title ?? "Quiz"}</span>
                  <div className="flex items-center gap-2">
                    <Badge
                      className={
                        a.score / a.total >= 0.7
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-destructive/15 text-destructive"
                      }
                      variant="secondary"
                    >
                      {a.score}/{a.total}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(a.completed_at)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Asistencia</CardTitle>
          <CardDescription>Últimos {data.attendance.length} registros de eventos.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col">
          {data.attendance.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin registros de asistencia todavía.</p>
          ) : (
            data.attendance.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-2 border-t border-border py-3 text-sm first:border-0 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="font-medium">{a.event?.title ?? "Evento"}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.event?.event_date ? formatDate(a.event.event_date) : formatDate(a.marked_at)}
                  </p>
                </div>
                <Badge
                  className={a.attended ? "bg-emerald-500/15 text-emerald-400" : "bg-destructive/15 text-destructive"}
                  variant="secondary"
                >
                  {a.attended ? "Presente" : "Ausente"}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
