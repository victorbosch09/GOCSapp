import { StatGrid } from "@/components/portal/stat-grid";
import { formatCredits } from "@/lib/format";
import type { OwnTrainingStats } from "@/lib/data/training";

export function TrainingStatsCard({ stats }: { stats: OwnTrainingStats }) {
  return (
    <section>
      <h2 className="section-header">Mis estadísticas</h2>
      <StatGrid
        stats={[
          { label: "Quizzes hechos", value: stats.quizzesAttempted },
          { label: "Quizzes aprobados", value: stats.quizzesPassed },
          { label: "Promedio", value: `${stats.avgScorePct}%` },
          { label: "Créditos por quizzes", value: formatCredits(stats.totalQuizCredits) },
          { label: "Módulos aprobados", value: stats.modulesAprobados },
          { label: "Módulos en curso", value: stats.modulesEnProgreso },
        ]}
      />
    </section>
  );
}
