import type { Metadata } from "next";
import { StatGrid } from "@/components/portal/stat-grid";
import { redirect } from "next/navigation";
import { getFullProfileData } from "@/lib/data/profile-service";
import { computeAchievements } from "@/lib/achievements";
import { getOwnAttendanceStreak, getOwnOfficialAttendanceCount } from "@/lib/data/attendance";
import { getOwnQuizAttempts } from "@/lib/data/quiz";
import { getOwnInventory } from "@/lib/data/dashboard";
import { RankProgression } from "@/components/profile/rank-progression";
import { CareerGrid } from "@/components/profile/career-grid";
import { formatDate, daysSince } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Skill, SkillEvaluation, Rank } from "@/types/database";

export const metadata: Metadata = { title: "Mi Perfil — G.O.C.S." };

const SEVERITY_COLOR: Record<string, string> = {
  leve: "bg-amber-500/15 text-amber-400",
  moderada: "bg-orange-500/15 text-orange-400",
  grave: "bg-red-500/15 text-red-400",
  "muy grave": "bg-red-700/15 text-red-600",
  extrema: "bg-destructive/15 text-destructive",
};

export default async function PerfilPage() {
  const data = await getFullProfileData();
  if (!data) redirect("/login");

  const { profile, evaluations, rewards, sanctions, contracts, allRanks, allSkills } = data;

  const [quizAttempts, attendanceStreak, inventory, officialAttendanceCount] = await Promise.all([
    getOwnQuizAttempts(),
    getOwnAttendanceStreak(),
    getOwnInventory(),
    getOwnOfficialAttendanceCount(),
  ]);

  const achievements = computeAchievements({
    joinDate: profile.join_date,
    isCommandStaff: profile.is_command_staff,
    isInstructor: profile.is_instructor,
    quizAttempts: quizAttempts.map((q) => ({ score: q.score, total: q.total })),
    attendanceStreak,
    contractsCount: contracts.length,
    inventoryCount: inventory.length,
  }).filter((a) => a.earned);

  // Instructor/bot-only evaluations (exclude quiz auto-evaluations)
  const instructorEvals = evaluations.filter(
    (e) => (e as { source?: string }).source !== "quiz"
  ) as (SkillEvaluation & { skill?: Skill | null })[];

  const approvedEvalsBySkillId = new Set<string>();
  for (const ev of instructorEvals) {
    if (ev.result === "aprobado") approvedEvalsBySkillId.add(ev.skill_id);
  }

  const typedSkills = allSkills as Skill[];
  const moduleSkills = typedSkills.filter((s) => s.category === "Modulo");
  const specialtySkills = typedSkills.filter((s) => s.category === "Curso especializado");
  const leadershipSkills = typedSkills.filter((s) => s.category === "Curso de liderazgo");

  const approvedModuleNumbers: number[] = [];
  for (const skill of moduleSkills) {
    if (!approvedEvalsBySkillId.has(skill.id)) continue;
    const match = skill.name.match(/^Mod\s+(\d+)/i);
    if (match) approvedModuleNumbers.push(parseInt(match[1]));
  }

  const approvedSpecialtyCourses = specialtySkills.filter((s) => approvedEvalsBySkillId.has(s.id)).length;
  const approvedLeadershipCourses = leadershipSkills
    .filter((s) => approvedEvalsBySkillId.has(s.id))
    .map((s) => s.name);

  const rank = profile.rank as Rank | null;
  const initials = profile.callsign.slice(0, 2).toUpperCase();

  const bio = (profile as { bio?: string | null }).bio;

  return (
    <div className="flex flex-col gap-8">
      <header className="sup-rojo -mx-4 -mt-4 flex flex-wrap items-center gap-6 rounded-b-3xl px-5 py-6 lg:mx-0 lg:mt-0 lg:rounded-[1.25rem] lg:px-8 lg:py-7">
        <Avatar className="size-24 shrink-0 lg:size-28">
          <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.callsign} />
          <AvatarFallback className="text-5xl">{initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h1 className="text-[4rem] break-words lg:text-[5.2rem]">{profile.callsign}</h1>
          <p className="mt-1.5 text-muted-foreground">
            {rank ? `${rank.name} (${rank.abbreviation})` : "Sin rango"}
            {profile.squad ? `, escuadra ${profile.squad}` : ""}
          </p>
          {bio && <p className="mt-2 max-w-[60ch]">{bio}</p>}
          {profile.discord_username && (
            <p className="mt-1 text-sm text-muted-foreground">Discord: @{profile.discord_username}</p>
          )}
          {(profile.is_command_staff || profile.is_instructor || approvedLeadershipCourses.length > 0) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {profile.is_command_staff && <Badge variant="secondary">Alto Mando</Badge>}
              {profile.is_instructor && <Badge variant="secondary">Instructor</Badge>}
              {approvedLeadershipCourses.map((c) => (
                <Badge key={c} variant="outline">{c}</Badge>
              ))}
            </div>
          )}
        </div>
      </header>

      <StatGrid
        stats={[
          { label: "Contratos", value: contracts.length },
          { label: "Módulos", value: approvedModuleNumbers.length },
          { label: "Cursos especializados", value: approvedSpecialtyCourses },
          { label: "Racha de asistencia", value: attendanceStreak },
        ]}
      />

      {/* ── Rank Progression ── */}
      <section id="progresion" className="scroll-mt-20">
        <h2 className="section-header">Progresión de rango</h2>
        <RankProgression
          allRanks={allRanks}
          currentRankId={profile.rank_id}
          contractsCount={contracts.length}
          approvedModuleNumbers={approvedModuleNumbers}
          approvedSpecialtyCourses={approvedSpecialtyCourses}
          approvedLeadershipCourses={approvedLeadershipCourses}
          officialAttendanceCount={officialAttendanceCount}
        />
      </section>


      {/* ── Career Grid ── */}
      <section>
        <h2 className="section-header">Carrera: módulos y cursos</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Solo evaluaciones cargadas por instructores o mando. Los quizzes de autoevaluación no cuentan aquí.
        </p>
        <CareerGrid
          allSkills={typedSkills}
          evaluations={evaluations as (SkillEvaluation & { skill?: Skill | null })[]}
        />
      </section>


      <div className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-3">
      {/* ── Achievements ── */}
      {achievements.length > 0 && (
        <section>
          <h2 className="section-header">Condecoraciones</h2>
          <div className="flex flex-wrap gap-2">
            {achievements.map((a) => (
              <span
                key={a.id}
                className="flex items-center gap-1.5 rounded-xl bg-card px-3 py-2 text-sm font-medium"
              >
                <span className="text-base">{a.emoji}</span> {a.label}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* ── Rewards ── */}
      {rewards.length > 0 && (
        <section>
          <h2 className="section-header">Recompensas y Reconocimientos</h2>
          <div className="flex flex-col gap-2">
            {(rewards as Array<{ id: string; title: string; description?: string | null; amount?: number | null }>).map((r) => (
              <div
                key={r.id}
                className="flex items-start gap-3 rounded-2xl bg-card p-4"
              >
                <div>
                  <p className="font-semibold">{r.title}</p>
                  {r.description && (
                    <p className="text-sm text-muted-foreground">{r.description}</p>
                  )}
                  {r.amount != null && (
                    <p className="text-sm text-emerald-400 font-medium">+{r.amount.toLocaleString()} cr</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Sanctions ── */}
      {sanctions.length > 0 && (
        <section>
          <h2 className="section-header">Sanciones ({sanctions.length})</h2>
          <div className="flex flex-col gap-2">
            {(sanctions as Array<{ id: string; severity: string; description?: string | null; amount_deducted?: number | null }>).map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-3 rounded-2xl bg-card p-4 text-sm"
              >
                <Badge className={SEVERITY_COLOR[s.severity] ?? "bg-muted text-muted-foreground"} variant="secondary">
                  {s.severity}
                </Badge>
                <span className="flex-1 text-muted-foreground">{s.description ?? "—"}</span>
                {s.amount_deducted != null && (
                  <span className="text-destructive font-medium">−{s.amount_deducted.toLocaleString()} cr</span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      </div>
    </div>
  );
}
