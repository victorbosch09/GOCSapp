"use client";

import { cn } from "@/lib/utils";
import type { Rank, RankRequirements } from "@/types/database";

type Props = {
  allRanks: Rank[];
  currentRankId: string | null;
  contractsCount: number;
  approvedModuleNumbers: number[];
  approvedSpecialtyCourses: number;
  approvedLeadershipCourses: string[];
  officialAttendanceCount: number;
};

function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="flex flex-col gap-1.5">
      <div className={cn("flex justify-between gap-3 text-sm", pct >= 100 && "text-emerald-400")}>
        <span>{label}</span>
        <span className="shrink-0 font-semibold tabular-nums">{value} de {max}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-border">
        <div
          className={cn("h-2 rounded-full transition-all", pct >= 100 ? "bg-emerald-500" : "bg-primary")}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function RankProgression({
  allRanks,
  currentRankId,
  contractsCount,
  approvedModuleNumbers,
  approvedSpecialtyCourses,
  approvedLeadershipCourses,
  officialAttendanceCount,
}: Props) {
  const currentIdx = allRanks.findIndex((r) => r.id === currentRankId);
  const nextRank = currentIdx >= 0 && currentIdx < allRanks.length - 1
    ? allRanks[currentIdx + 1]
    : null;

  const reqs: RankRequirements | null = nextRank?.requirements_json ?? null;

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)]">
      {/* Next rank progress bars */}
      {nextRank && reqs && (
        <div className="sup-hueso flex flex-col gap-4 rounded-2xl p-5">
          <div>
            <p className="text-sm text-muted-foreground">Siguiente rango</p>
            <p className="font-heading mt-1 text-[3.1rem]! leading-[0.9]!">{nextRank.name}</p>
            <p className="mt-1.5 text-muted-foreground">{nextRank.weekly_wage.toLocaleString()} cr por semana</p>
          </div>

          {reqs.attendance_days && (
            <ProgressBar
              label="Días oficiales de asistencia"
              value={officialAttendanceCount}
              max={reqs.attendance_days}
            />
          )}

          {reqs.contracts && (
            <ProgressBar
              label="Contratos completados"
              value={contractsCount}
              max={reqs.contracts}
            />
          )}

          {reqs.modules && reqs.modules.length > 0 && (
            <ProgressBar
              label={`Módulos requeridos (${reqs.modules.map((m) => `Mod ${m}`).join(", ")})`}
              value={reqs.modules.filter((m) => approvedModuleNumbers.includes(m)).length}
              max={reqs.modules.length}
            />
          )}

          {reqs.specialty_courses && reqs.specialty_courses > 0 && (
            <ProgressBar
              label="Cursos de rol especializado"
              value={approvedSpecialtyCourses}
              max={reqs.specialty_courses}
            />
          )}

          {reqs.leadership_course && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{reqs.leadership_course}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 font-medium",
                  approvedLeadershipCourses.includes(reqs.leadership_course)
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {approvedLeadershipCourses.includes(reqs.leadership_course) ? "Completado" : "Pendiente"}
              </span>
            </div>
          )}

          {reqs.mission_days && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Días de misión de prueba con especialidad ({reqs.mission_days} requeridos)</span>
              <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-muted-foreground">
                Coordinado con mando
              </span>
            </div>
          )}

          {reqs.requires_vote && (
            <p className="text-sm text-amber-400">
              Este ascenso también requiere votación grupal del mando.
            </p>
          )}
        </div>
      )}

      <ol className={cn("divide-y divide-border rounded-2xl bg-card px-3 py-2", !(nextRank && reqs) && "xl:col-span-2")}>
        {allRanks.map((rank, idx) => {
          const isCurrent = rank.id === currentRankId;
          const isPast = currentIdx >= 0 && idx < currentIdx;
          return (
            <li
              key={rank.id}
              aria-current={isCurrent ? "true" : undefined}
              className={cn("flex flex-wrap items-center gap-x-4 gap-y-0.5 px-3 py-3", isCurrent && "sup-hueso rounded-xl")}
            >
              <span className={cn("w-12 font-semibold", !isCurrent && !isPast && "text-muted-foreground")}>{rank.abbreviation}</span>
              <span className={cn("flex-1", !isCurrent && !isPast && "text-muted-foreground")}>
                {rank.name}
                {isPast && <span className="sr-only"> (superado)</span>}
              </span>
              <span className={cn("text-sm tabular-nums", !isCurrent && "text-muted-foreground")}>
                {isCurrent && "Tu rango, "}
                {rank.weekly_wage.toLocaleString()} cr
              </span>
              {isCurrent && rank.promotion_requirement && (
                <p className="w-full text-sm text-muted-foreground">Requisito siguiente: {rank.promotion_requirement}</p>
              )}
            </li>
          );
        })}
      </ol>

      {!nextRank && currentRankId && (
        <p className="text-sm text-muted-foreground text-center py-2">
          Has alcanzado el rango máximo de la escala operativa.
        </p>
      )}
    </div>
  );
}
