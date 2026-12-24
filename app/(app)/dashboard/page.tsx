import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, Crosshair, ShoppingBag, Users } from "lucide-react";
import { getCurrentProfile } from "@/lib/data/profile";
import {
  getOwnTransactions,
  getOwnContracts,
  getOwnNotifications,
  getOwnInventory,
} from "@/lib/data/dashboard";
import { getRanks } from "@/lib/data/admin";
import { getOwnQuizAttempts } from "@/lib/data/quiz";
import { getOwnEvaluations } from "@/lib/data/training";
import { nextPaymentDate, formatCredits, formatDate, rankLabel, daysSince } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { InventoryCard } from "@/components/dashboard/inventory-card";
import { ProfileCard } from "@/components/dashboard/profile-card";
import { TacticalTipCard } from "@/components/dashboard/tactical-tip-card";
import { OnboardingModal } from "@/components/dashboard/onboarding-modal";
import { UpcomingEventsCard } from "@/components/dashboard/upcoming-events-card";
import { NotificationCard } from "@/components/dashboard/notification-card";
import { NextRankCard } from "@/components/dashboard/next-rank-card";
import { ActivityFeedCard, type ActivityItem } from "@/components/dashboard/activity-feed-card";
import { getUpcomingEventsForDashboard, getOwnAttendanceStreak, getOwnAttendanceHistory } from "@/lib/data/attendance";
import { computeAchievements } from "@/lib/achievements";
import { AchievementsCard } from "@/components/dashboard/achievements-card";
import { AttendanceHeatmap } from "@/components/dashboard/attendance-heatmap";
import { DailyRewardButton } from "@/components/dashboard/daily-reward-button";

export const metadata: Metadata = { title: "Portal — G.O.C.S." };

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

const QUICK_LINKS = [
  { href: "/entrenamiento", label: "Entrenamiento", sub: "Quizzes y módulos", icon: Crosshair, tone: "sup-fosforo" },
  { href: "/tienda", label: "Tienda", sub: "Armamento y vehículos", icon: ShoppingBag, tone: "sup-rojo" },
  { href: "/equipo", label: "Equipo", sub: "Escalafón del clan", icon: Users, tone: "sup-hueso" },
  { href: "/manual", label: "Manual", sub: "Reglamento V2", icon: BookOpen, tone: "sup-fosforo" },
];

export default async function DashboardPage() {
  const [
    profile,
    transactions,
    contracts,
    notifications,
    inventory,
    upcomingEvents,
    ranks,
    quizAttempts,
    evaluations,
    attendanceStreak,
    attendanceHistory,
  ] = await Promise.all([
    getCurrentProfile(),
    getOwnTransactions(),
    getOwnContracts(),
    getOwnNotifications(),
    getOwnInventory(),
    getUpcomingEventsForDashboard(),
    getRanks(),
    getOwnQuizAttempts(),
    getOwnEvaluations(),
    getOwnAttendanceStreak(),
    getOwnAttendanceHistory(),
  ]);

  const activity: ActivityItem[] = [
    ...transactions
      .filter((t) => t.type === "Compra Armamento" || t.type === "Compra Vehiculo")
      .map((t) => ({ id: `txn-${t.id}`, kind: "compra" as const, label: t.detail ?? t.type, at: t.created_at })),
    ...contracts.map((c) => ({
      id: `contract-${c.id}`,
      kind: "contrato" as const,
      label: c.risk_level ? `Contrato — nivel ${c.risk_level}` : "Contrato",
      at: c.created_at,
    })),
    ...quizAttempts.map((q) => ({
      id: `quiz-${q.id}`,
      kind: "quiz" as const,
      label: `${q.quiz?.title ?? "Quiz"} — ${q.score}/${q.total}`,
      at: q.completed_at,
    })),
    ...evaluations.map((e) => ({
      id: `eval-${e.id}`,
      kind: "evaluacion" as const,
      label: e.skill?.name ?? "Evaluación",
      at: e.evaluated_at,
    })),
  ]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 5);

  const achievements = computeAchievements({
    joinDate: profile.join_date,
    isCommandStaff: profile.is_command_staff,
    isInstructor: profile.is_instructor,
    quizAttempts: quizAttempts.map((q) => ({ score: q.score, total: q.total })),
    attendanceStreak,
    contractsCount: contracts.length,
    inventoryCount: inventory.length,
  });

  const todayStr = new Date().toISOString().split("T")[0];

  const weeklyWage = profile.rank?.weekly_wage ?? 0;
  // nextPaymentDate() es medianoche del servidor (UTC en Vercel): al mediodía el lunes sigue siendo lunes en la hora del clan.
  const payDay = new Date(nextPaymentDate().getTime() + 12 * 60 * 60 * 1000);

  return (
    <div className="flex flex-col gap-7">
      {!profile.onboarded && <OnboardingModal />}

      {/* ── IDENTIDAD, SALDO Y PAGO ── */}
      <section className="sup-rojo -mx-4 -mt-4 flex flex-wrap overflow-hidden rounded-b-3xl lg:mx-0 lg:mt-0 lg:rounded-[1.25rem]">
        <div className="flex min-w-0 flex-[999_1_26rem] flex-col justify-between gap-7 p-5 lg:p-7">
          <div className="flex items-center gap-4">
            <Avatar className="size-20 shrink-0 lg:size-22">
              {profile.avatar_url && <AvatarImage src={profile.avatar_url} alt={profile.callsign} />}
              <AvatarFallback className="text-4xl">{profile.callsign.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h1 className="text-[4rem] break-words lg:text-[5.2rem]">{profile.callsign}</h1>
              <p className="mt-1.5 text-muted-foreground">
                {rankLabel(profile)}
                {profile.squad ? `, escuadra ${profile.squad}` : ""}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-x-8 gap-y-5">
            <div>
              <p className="stat-number text-[3.6rem]! tabular-nums lg:text-[4.2rem]!">{formatCredits(profile.cached_balance)}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">Saldo disponible</p>
            </div>
            <div className="min-w-44 flex-1">
              <p className="font-semibold">
                Próximo pago: {formatDate(payDay)}, {formatCredits(weeklyWage)}
              </p>
              <p className="text-sm text-muted-foreground">
                Sueldo semanal de tu rango. {daysSince(profile.join_date)} días activo en el clan
              </p>
            </div>
            <DailyRewardButton
              alreadyClaimed={profile.last_login_date === todayStr}
              currentStreak={profile.login_streak ?? 0}
            />
          </div>
        </div>
        <Image
          src="/img/fila-cqb.jpg"
          alt=""
          width={720}
          height={480}
          priority
          className="h-36 min-w-0 flex-[1_1_18rem] object-cover lg:h-auto lg:max-h-76"
        />
      </section>

      {/* ── LO QUE TOCA AHORA ── */}
      <div className="grid items-start gap-x-6 gap-y-7 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <UpcomingEventsCard events={upcomingEvents} />
        <div className={upcomingEvents.length === 0 ? "xl:col-span-2" : undefined}>
          <NotificationCard notifications={notifications} />
        </div>
      </div>

      {/* ── ACCESOS ── */}
      <nav aria-label="Accesos rápidos" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {QUICK_LINKS.map((q) => {
          const Icon = q.icon;
          return (
            <Link key={q.href} href={q.href} className="rounded-2xl bg-card p-5 transition-colors hover:bg-secondary">
              <span className={`mb-3.5 flex size-11 items-center justify-center rounded-xl ${q.tone}`}>
                <Icon size={21} aria-hidden="true" />
              </span>
              <p className="font-semibold">{q.label}</p>
              <p className="text-sm text-muted-foreground">{q.sub}</p>
            </Link>
          );
        })}
      </nav>

      {/* ── CÓMO VOY ── */}
      <div className="grid items-start gap-x-6 gap-y-7 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <AttendanceHeatmap history={attendanceHistory} />
        <div className={attendanceHistory.length === 0 ? "xl:col-span-2" : undefined}>
          <NextRankCard currentRank={profile.rank} ranks={ranks} />
        </div>
      </div>

      {/* ── HISTORIAL ── */}
      <div className="grid items-start gap-x-6 gap-y-7 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Movimientos recientes</CardTitle>
            <span className="text-sm text-muted-foreground">{transactions.length} registros</span>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin movimientos todavía.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-0">Fecha</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead className="hidden sm:table-cell">Detalle</TableHead>
                    <TableHead className="pr-0 text-right">Monto</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="pl-0 text-muted-foreground">{formatDate(t.created_at)}</TableCell>
                      <TableCell>
                        <Badge className={TXN_BADGE[t.type] ?? ""} variant="secondary">{t.type}</Badge>
                      </TableCell>
                      <TableCell className="hidden max-w-[16rem] truncate text-muted-foreground sm:table-cell">{t.detail ?? "—"}</TableCell>
                      <TableCell className={`pr-0 text-right font-medium tabular-nums ${t.amount >= 0 ? "text-emerald-400" : "text-destructive"}`}>
                        {t.amount >= 0 ? "+" : ""}{formatCredits(t.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
        <ActivityFeedCard items={activity} />
      </div>

      <div className="grid items-start gap-x-6 gap-y-7 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        {contracts.length > 0 && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Historial de contratos</CardTitle>
              <span className="text-sm text-muted-foreground">{contracts.length} registros</span>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-0">Fecha</TableHead>
                    <TableHead>Riesgo</TableHead>
                    <TableHead className="hidden sm:table-cell">Bonos</TableHead>
                    <TableHead className="pr-0 text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contracts.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="pl-0 text-muted-foreground">{formatDate(c.contract_date)}</TableCell>
                      <TableCell>{c.risk_level ? `Niv. ${c.risk_level}` : "—"}</TableCell>
                      <TableCell className="hidden max-w-[20rem] sm:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {Array.isArray(c.bonuses) && c.bonuses.length > 0 ? (
                            (c.bonuses as string[]).map((b) => <Badge key={b} variant="secondary">{b}</Badge>)
                          ) : <span className="text-muted-foreground">—</span>}
                        </div>
                      </TableCell>
                      <TableCell className="pr-0 text-right font-medium text-emerald-400 tabular-nums">+{formatCredits(c.total_amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
        <div className={contracts.length === 0 ? "xl:col-span-2" : undefined}>
          <InventoryCard items={inventory} />
        </div>
      </div>

      <div className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-3">
        <AchievementsCard achievements={achievements} />
        <TacticalTipCard />
        <ProfileCard bio={profile.bio} avatarUrl={profile.avatar_url} discordUsername={profile.discord_username} callsign={profile.callsign} profileId={profile.id} />
      </div>
    </div>
  );
}
